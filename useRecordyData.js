import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { InAppBrowser, AndroidViewStyle } from "@capacitor/inappbrowser";
import { supabase } from "../supabaseClient";
import { scheduleLabel } from "../lib/schedule";

// The custom URL scheme the native app registers so the OS can hand control
// back to it after the system browser finishes the Google OAuth flow — same
// pattern as com.finsta.app://auth-callback in the FinSta project. Must
// match capacitor.config.json's appId, and must be added to Supabase's
// Redirect URLs allowlist (see README).
const NATIVE_AUTH_REDIRECT = "com.bipongcorp.recordy://auth-callback";

// Fetches groups/students/enrollments/attendance from Supabase and reshapes
// them into the same { groups: [{ id, name, schedule, scheduleDays,
// sessionDatesSoFar, members: [{ id, name, gender, records }] }] } shape
// the UI components use, so the components themselves don't need to know
// they're talking to a database. Also owns auth/admin state and exposes
// the write operations (as async functions that hit Supabase directly —
// Realtime subscriptions below pick up the resulting change and refresh
// local state for every connected client, including the one that wrote it).

export function useRecordyData() {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const [rawGroups, setRawGroups] = useState([]);
  const [rawStudents, setRawStudents] = useState([]);
  const [rawEnrollments, setRawEnrollments] = useState([]);
  const [rawAttendance, setRawAttendance] = useState([]);
  const [rawDayMarks, setRawDayMarks] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState(null);
  // Recent local attendance writes, keyed "group|student|date". A reload that
  // was already in flight when a write happened can return older data; these
  // entries are re-applied on top of whatever a reload returns until they're
  // confirmed and old enough that the server data must include them.
  const pendingRef = useRef(new Map());
  const [toast, setToast] = useState(null); // { msg, kind: "ok" | "error", id }

  const notify = useCallback((msg, kind = "ok") => {
    setToast({ msg, kind, id: Date.now() });
  }, []);

  // Turns a raw Supabase error into something a person can act on.
  const explain = (err) => {
    const m = err?.message || "unknown error";
    if (/row-level security|permission denied|JWT/i.test(m)) {
      return `Not saved: this Google account isn't allowed to edit (add its email to the admins table, then sign in again). [${m}]`;
    }
    return `Not saved: ${m}`;
  };
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), toast.kind === "error" ? 6000 : 2200);
    return () => clearTimeout(t);
  }, [toast]);

  // ---- Auth ----
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function checkAdmin() {
      setAuthLoading(true);
      if (!session) {
        if (!cancelled) {
          setIsAdmin(false);
          setAuthLoading(false);
        }
        return;
      }
      // RLS on `admins` only allows an admin to read the table at all, so a
      // non-empty result here is itself proof of admin status.
      const { data } = await supabase.from("admins").select("email").limit(1);
      if (!cancelled) {
        setIsAdmin(Boolean(data && data.length > 0));
        setAuthLoading(false);
      }
    }
    checkAdmin();
    return () => {
      cancelled = true;
    };
  }, [session]);

  // ---- Native OAuth deep link ----
  // Web builds finish the OAuth dance by Supabase redirecting the browser
  // back to redirectTo, where detectSessionInUrl (default true) parses it
  // automatically. There's no equivalent browser navigation inside a
  // Capacitor app, so instead: the system browser (opened below, never the
  // in-app webview — Google blocks embedded webviews) redirects to our
  // custom URL scheme, the OS hands that URL to this listener via the App
  // plugin, and we manually exchange it for a session.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    // getLaunchUrl() (cold start) and appUrlOpen (warm/running app) can
    // both fire for the exact same deep link on some Capacitor/Android
    // combinations — guard against processing the same URL (and burning
    // its one-time PKCE code) twice.
    const handledUrl = { current: null };

    async function handleDeepLink(url) {
      if (!url) return;
      if (!url.startsWith(NATIVE_AUTH_REDIRECT)) {
        // Shows up whether or not this is even the auth callback — if you
        // never see this at all after signing in, the deep link isn't
        // reaching the app; if you see it with an unexpected-looking URL,
        // that's the bug.
        setAuthError(`Unexpected deep link received: ${url.slice(0, 150)}`);
        return;
      }
      if (handledUrl.current === url) return;
      handledUrl.current = url;

      // exchangeCodeForSession expects the bare authorization code, not the
      // full callback URL — it sends whatever's passed here directly to the
      // server as auth_code, so passing the whole URL string here silently
      // produces a code the server can't match to any flow.
      const code = new URL(url).searchParams.get("code");
      if (!code) {
        setAuthError(`No 'code' parameter found in callback URL: ${url.slice(0, 150)}`);
        return;
      }

      await InAppBrowser.close().catch(() => {});
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        const { data: sessionCheck } = await supabase.auth.getSession();
        if (sessionCheck?.session) {
          // Sign-in actually succeeded via some other path (e.g. a
          // concurrent handler) despite this particular call failing —
          // nothing wrong for the user to see.
          setAuthError(null);
        } else {
          console.error("Google sign-in failed:", exchangeError.message, url);
          setAuthError(`${exchangeError.message} (url: ${url.slice(0, 120)})`);
        }
      } else {
        setAuthError(null);
      }
    }

    // Warm case: app is already running (foreground or backgrounded but
    // alive), so the OS delivers the deep link as a runtime event.
    const sub = CapApp.addListener("appUrlOpen", ({ url }) => handleDeepLink(url));

    // Cold case: Android killed the app's process while the sign-in sheet
    // was open (common under memory pressure), so the deep link launched a
    // brand new instance instead — that URL only shows up via getLaunchUrl,
    // not as an appUrlOpen event, since there's no running listener to have
    // caught it at the moment it actually arrived.
    CapApp.getLaunchUrl().then((result) => handleDeepLink(result?.url));

    return () => {
      sub.remove();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (Capacitor.isNativePlatform()) {
      // skipBrowserRedirect: we open the URL ourselves via openInSystemBrowser
      // instead of letting Supabase navigate the in-app webview — Google's
      // sign-in page refuses to load inside an embedded webview. Unlike a
      // plain "open in browser" call, openInSystemBrowser explicitly forces
      // Chrome Custom Tabs (Android) / SFSafariViewController (iOS) rather
      // than potentially falling back to a separate browser app — and the
      // Android bottom-sheet style below makes it visually unmistakable as
      // an in-app overlay rather than a full-screen tab switch.
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: NATIVE_AUTH_REDIRECT, skipBrowserRedirect: true },
      });
      if (oauthError) {
        console.error("Google sign-in failed:", oauthError.message);
        return;
      }
      if (data?.url) {
        await InAppBrowser.openInSystemBrowser({
          url: data.url,
          options: {
            android: {
              showTitle: true,
              hideToolbarOnScroll: false,
              viewStyle: AndroidViewStyle.BOTTOM_SHEET,
              startAnimation: 2, // SLIDE_IN_LEFT
              exitAnimation: 3, // SLIDE_OUT_RIGHT
            },
            iOS: {
              closeButtonText: 0, // DismissStyle.CLOSE
              viewStyle: 0, // iOSViewStyle.PAGE_SHEET
              animationEffect: 2, // COVER_VERTICAL
              enableBarsCollapsing: true,
              enableReadersMode: false,
            },
          },
        });
      }
      return;
    }

    // Web: Supabase falls back to whatever "Site URL" is set in the
    // dashboard if redirectTo doesn't match an entry in Redirect URLs, so
    // passing the current origin means it correctly returns to localhost
    // during dev and to your real domain once deployed — as long as both
    // are also listed in Supabase's Redirect URLs allowlist (see README).
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  // ---- Data fetch ----
  // PostgREST returns at most 1000 rows per request, so large tables
  // (attendance grows fast) must be read in pages or rows silently vanish.
  const fetchAllRows = async (table, orderCol) => {
    const PAGE = 1000;
    let from = 0;
    const out = [];
    for (;;) {
      const { data, error: err } = await supabase
        .from(table)
        .select("*")
        .order(orderCol, { ascending: true })
        .range(from, from + PAGE - 1);
      if (err) return { data: null, error: err };
      out.push(...(data || []));
      if (!data || data.length < PAGE) return { data: out, error: null };
      from += PAGE;
    }
  };

  const refetchAll = useCallback(async () => {
    setError(null);
    const [groupsRes, studentsRes, enrollmentsRes, attendanceRes, dayMarksRes] = await Promise.all([
      supabase.from("groups").select("*").order("created_at"),
      supabase.from("students").select("*").order("name"),
      fetchAllRows("enrollments", "id"),
      fetchAllRows("attendance", "id"),
      fetchAllRows("day_marks", "id"),
    ]);
    const firstError = groupsRes.error || studentsRes.error || enrollmentsRes.error || attendanceRes.error || dayMarksRes.error;
    if (firstError) {
      setError(firstError.message);
      setDataLoading(false);
      return;
    }

    // Re-apply recent local writes on top of the fetched attendance.
    const now = Date.now();
    let attendance = attendanceRes.data || [];
    for (const [key, w] of pendingRef.current) {
      if (w.doneAt && now - w.doneAt > 6000) {
        pendingRef.current.delete(key);
        continue;
      }
      attendance = attendance.filter((r) => `${r.group_id}|${r.student_id}|${r.date}` !== key);
      if (w.status) attendance.push({ group_id: w.group_id, student_id: w.student_id, date: w.date, status: w.status });
    }

    setRawGroups(groupsRes.data || []);
    setRawStudents(studentsRes.data || []);
    setRawEnrollments(enrollmentsRes.data || []);
    setRawAttendance(attendance);
    setRawDayMarks(dayMarksRes.data || []);
    setDataLoading(false);
  }, []);

  useEffect(() => {
    const onWake = () => {
      if (document.visibilityState !== "hidden") refetchAll();
    };
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => {
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, [refetchAll]);

  useEffect(() => {
    refetchAll();
  }, [refetchAll]);

  // ---- Realtime: any change to these tables refreshes everyone's view ----
  useEffect(() => {
    const channel = supabase
      .channel("recordy-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "groups" }, refetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "students" }, refetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "enrollments" }, refetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "attendance" }, refetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "day_marks" }, refetchAll)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetchAll]);

  // ---- Reshape into the UI's expected `groups` structure ----
  const groups = useMemo(() => {
    const studentsById = new Map(rawStudents.map((s) => [s.id, s]));

    return rawGroups.map((g) => {
      const enrolledStudentIds = rawEnrollments.filter((e) => e.group_id === g.id).map((e) => e.student_id);

      const members = enrolledStudentIds
        .map((studentId) => {
          const student = studentsById.get(studentId);
          if (!student) return null;
          const records = {};
          for (const a of rawAttendance) {
            if (a.group_id === g.id && a.student_id === studentId) records[a.date] = a.status;
          }
          return { id: student.id, name: student.name, gender: student.gender, records };
        })
        .filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name));

      return {
        id: g.id,
        name: g.name,
        kind: g.kind,
        schedule: g.schedule_label || scheduleLabel(g.schedule_days),
        scheduleDays: g.schedule_days || [],
        members,
        dayMarks: Object.fromEntries(
          rawDayMarks.filter((d) => d.group_id === g.id).map((d) => [d.date, { type: d.type, note: d.note }])
        ),
      };
    });
  }, [rawGroups, rawStudents, rawEnrollments, rawAttendance, rawDayMarks]);

  // ---- Mutations ----
  // Every mutation just writes to Supabase; the Realtime subscription above
  // is what actually updates `groups` for this tab and every other
  // connected device, so none of these touch local state directly.

  const addGroup = useCallback(async (name, scheduleDays) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    await supabase.from("groups").insert({
      name: trimmed,
      kind: "Class",
      schedule_label: scheduleLabel(scheduleDays),
      schedule_days: scheduleDays,
    });
  }, []);

  const updateGroup = useCallback(async (groupId, name, scheduleDays) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    await supabase
      .from("groups")
      .update({
        name: trimmed,
        schedule_label: scheduleLabel(scheduleDays),
        schedule_days: scheduleDays,
      })
      .eq("id", groupId);
  }, []);

  const addStudent = useCallback(async (groupId, name, gender) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const { data: student, error: studentError } = await supabase
      .from("students")
      .insert({ name: trimmed, gender })
      .select()
      .single();
    if (studentError || !student) return;
    await supabase.from("enrollments").insert({ group_id: groupId, student_id: student.id });
  }, []);

  const enrollExisting = useCallback(async (groupId, studentId) => {
    await supabase.from("enrollments").insert({ group_id: groupId, student_id: studentId });
  }, []);

  const removeStudent = useCallback(async (groupId, studentId) => {
    // Unenrolling from this group only — the student and their records in
    // any other group are untouched. Attendance rows for this group cascade
    // via the FK, and the enrollment cascades too.
    await supabase.from("enrollments").delete().match({ group_id: groupId, student_id: studentId });
  }, []);

  const deleteStudent = useCallback(async (studentId) => {
    // Permanent: removes the student's global record entirely, plus every
    // enrollment and attendance row for them in every group (cascading FKs)
    // — not just one group's enrollment like removeStudent above.
    await supabase.from("students").delete().eq("id", studentId);
  }, []);

  const updateStudent = useCallback(async (_groupId, studentId, patch) => {
    // Name/gender live on the global student row, so this updates them
    // everywhere that student is enrolled, not just one group.
    await supabase.from("students").update(patch).eq("id", studentId);
  }, []);

  // Applies a status change to local state immediately (so the UI never
  // waits on the network or on Realtime), then writes it. If the write is
  // rejected — most often because the signed-in account isn't in the
  // `admins` table — the error is shown and local state is re-synced.
  const applyLocalStatus = useCallback((changes) => {
    for (const c of changes) pendingRef.current.set(`${c.group_id}|${c.student_id}|${c.date}`, { ...c, doneAt: null });
    setRawAttendance((rows) => {
      const keyOf = (r) => `${r.group_id}|${r.student_id}|${r.date}`;
      const changed = new Set(changes.map(keyOf));
      const kept = rows.filter((r) => !changed.has(keyOf(r)));
      return [...kept, ...changes.filter((c) => c.status)];
    });
  }, []);

  const settlePending = useCallback((changes, ok) => {
    for (const c of changes) {
      const key = `${c.group_id}|${c.student_id}|${c.date}`;
      if (ok) {
        const w = pendingRef.current.get(key);
        if (w) w.doneAt = Date.now();
      } else {
        pendingRef.current.delete(key);
      }
    }
  }, []);

  // status === null clears the record (back to "not recorded").
  const setStatus = useCallback(
    async (groupId, studentId, date, status) => {
      applyLocalStatus([{ group_id: groupId, student_id: studentId, date, status }]);
      let res;
      try {
        res = status
          ? await supabase
              .from("attendance")
              .upsert({ group_id: groupId, student_id: studentId, date, status }, { onConflict: "group_id,student_id,date" })
              .select()
          : await supabase.from("attendance").delete().match({ group_id: groupId, student_id: studentId, date }).select();
      } catch (e) {
        res = { error: { message: e?.message || String(e) } };
      }
      const change = { group_id: groupId, student_id: studentId, date, status };
      if (res.error) {
        settlePending([change], false);
        notify(explain(res.error), "error");
        refetchAll();
      } else if (status && (!res.data || res.data.length === 0)) {
        settlePending([change], false);
        // Server answered without error but stored nothing — typically a
        // policy silently filtering the write.
        notify("Not saved: the server accepted the request but stored nothing. Check that your account is in the admins table.", "error");
        refetchAll();
      } else {
        settlePending([change], true);
        notify(status ? `Saved · ${date}` : `Cleared · ${date}`);
      }
    },
    [applyLocalStatus, settlePending, notify, refetchAll]
  );

  // Sets the same status for many students on one date (e.g. "Mark all present").
  const markAll = useCallback(
    async (groupId, studentIds, date, status) => {
      if (studentIds.length === 0) return;
      const changes = studentIds.map((id) => ({ group_id: groupId, student_id: id, date, status }));
      applyLocalStatus(changes);
      const { error: err } = await supabase.from("attendance").upsert(changes, { onConflict: "group_id,student_id,date" });
      if (err) {
        settlePending(changes, false);
        notify(explain(err), "error");
        refetchAll();
      } else {
        settlePending(changes, true);
        notify(`Marked ${studentIds.length} ${status}`);
      }
    },
    [applyLocalStatus, settlePending, notify, refetchAll]
  );

  const cycleStatus = useCallback(
    async (groupId, studentId, date) => {
      const order = ["present", "late", "absent"];
      const group = groups.find((g) => g.id === groupId);
      const member = group?.members.find((m) => m.id === studentId);
      const current = member?.records?.[date];
      const next = order[(order.indexOf(current) + 1) % order.length];
      await setStatus(groupId, studentId, date, next);
    },
    [groups, setStatus]
  );

  const setDayMark = useCallback(
    async (groupId, date, type, note) => {
      const { error: err } = await supabase
        .from("day_marks")
        .upsert({ group_id: groupId, date, type, note: note || "" }, { onConflict: "group_id,date" });
      if (err) notify(explain(err), "error");
      else {
        notify("Day mark saved");
        refetchAll();
      }
    },
    [notify, refetchAll]
  );

  const clearDayMark = useCallback(
    async (groupId, date) => {
      const { error: err } = await supabase.from("day_marks").delete().match({ group_id: groupId, date });
      if (err) notify(explain(err), "error");
      else {
        notify("Day mark cleared");
        refetchAll();
      }
    },
    [notify, refetchAll]
  );

  return {
    session,
    isAdmin,
    authLoading,
    authError,
    signInWithGoogle,
    signOut,
    groups,
    dataLoading,
    error,
    addGroup,
    updateGroup,
    addStudent,
    enrollExisting,
    removeStudent,
    deleteStudent,
    updateStudent,
    setStatus,
    markAll,
    toast,
    cycleStatus,
    setDayMark,
    clearDayMark,
  };
}
