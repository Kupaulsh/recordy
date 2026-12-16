import { useMemo, useState } from "react";
import { User, LogOut } from "lucide-react";
import { useRecordyData } from "./hooks/useRecordyData";
import { buildAllGroup, getStudentEnrollments } from "./lib/students";
import GroupPicker from "./components/GroupPicker";
import Roster from "./components/Roster";
import Calendar from "./components/Calendar";
import Records from "./components/Records";
import Statistics from "./components/Statistics";
import StudentPicker from "./components/StudentPicker";
import MemberHome from "./components/MemberHome";
import MemberStatistics from "./components/MemberStatistics";

export default function App() {
  const {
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
    cycleStatus,
    setStatus,
    markAll,
    toast,
    setDayMark,
    clearDayMark,
  } = useRecordyData();

  const [appMode, setAppMode] = useState(null); // null | "member"
  const [meId, setMeId] = useState(null);
  const [activeGroupId, setActiveGroupId] = useState("all");
  const [adminTab, setAdminTab] = useState("roster");
  const [memberTab, setMemberTab] = useState("mine");

  const activeGroup = useMemo(
    () => (activeGroupId === "all" ? buildAllGroup(groups) : groups.find((g) => g.id === activeGroupId) || buildAllGroup(groups)),
    [groups, activeGroupId]
  );

  const meEnrollments = useMemo(() => (meId ? getStudentEnrollments(groups, meId) : []), [groups, meId]);

  if (authLoading || dataLoading) {
    return <FullScreenMessage title="Loading…" />;
  }

  if (error) {
    return <FullScreenMessage title="Couldn't load Recordy" detail={error} />;
  }

  const showAdmin = Boolean(session && isAdmin);
  const showMember = !showAdmin && appMode === "member";

  if (!showAdmin && !showMember) {
    return (
      <Landing
        session={session}
        isAdmin={isAdmin}
        authError={authError}
        onSignIn={signInWithGoogle}
        onSignOut={signOut}
        onContinueAsStudent={() => setAppMode("member")}
      />
    );
  }

  return (
    <div className="app-shell" style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Top bar */}
      <div style={{ borderBottom: "1px solid #DAD6CC", background: "#FBFAF6", padding: "14px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {showAdmin ? (
            <GroupPicker groups={groups} value={activeGroupId} onChange={setActiveGroupId} onAddGroup={addGroup} onUpdateGroup={updateGroup} asLogo />
          ) : (
            <div style={{ width: 30, height: 30, borderRadius: 7, background: "#2F5D50", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <User size={15} color="#F7F5F0" />
            </div>
          )}
          <span className="disp" style={{ fontWeight: 700, fontSize: 17, letterSpacing: -0.3 }}>
            Recordy
          </span>
        </div>

        {showAdmin ? (
          <button
            onClick={signOut}
            style={{ display: "flex", alignItems: "center", gap: 6, border: "1px solid #DAD6CC", background: "#FFFFFF", color: "#5C574C", padding: "7px 12px", borderRadius: 7, fontSize: 12.5, fontWeight: 600 }}
          >
            <LogOut size={13} />
            Sign out
          </button>
        ) : (
          <button
            onClick={() => {
              setAppMode(null);
              setMeId(null);
            }}
            style={{ border: "none", background: "transparent", color: "#7A756A", fontSize: 12.5, fontWeight: 600 }}
          >
            Exit
          </button>
        )}
      </div>

      {showMember && meEnrollments.length === 0 ? (
        <StudentPicker groups={groups} onSelect={setMeId} />
      ) : (
        <>
          {/* Section tabs */}
          <div style={{ display: "flex", gap: 4, padding: "0 22px", borderBottom: "1px solid #DAD6CC", background: "#F7F5F0" }}>
            {(showAdmin
              ? [
                  { id: "roster", label: "Roster" },
                  { id: "calendar", label: "Calendar" },
                  { id: "students", label: "Records" },
                  { id: "statistics", label: "Statistics" },
                ]
              : [
                  { id: "mine", label: "Student" },
                  { id: "calendar", label: "Calendar" },
                  { id: "statistics", label: "Statistics" },
                ]
            ).map((t) => {
              const current = showAdmin ? adminTab : memberTab;
              const setCurrent = showAdmin ? setAdminTab : setMemberTab;
              const active = current === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setCurrent(t.id)}
                  style={{
                    border: "none",
                    background: "transparent",
                    padding: "12px 4px",
                    marginRight: 20,
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: active ? "#1C2321" : "#9B968A",
                    borderBottom: active ? "2px solid #2F5D50" : "2px solid transparent",
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {showAdmin ? (
            adminTab === "roster" ? (
              <Roster groups={groups} activeGroup={activeGroup} activeGroupId={activeGroupId} cycleStatus={cycleStatus} markAll={markAll} setDayMark={setDayMark} clearDayMark={clearDayMark} />
            ) : adminTab === "calendar" ? (
              <Calendar groups={groups} groupId={activeGroupId} isAdmin={showAdmin} setDayMark={setDayMark} clearDayMark={clearDayMark} setStatus={setStatus} markAll={markAll} />
            ) : adminTab === "students" ? (
              <Records
                groups={groups}
                activeGroup={activeGroup}
                activeGroupId={activeGroupId}
                addStudent={addStudent}
                enrollExisting={enrollExisting}
                removeStudent={removeStudent}
                deleteStudent={deleteStudent}
                updateStudent={updateStudent}
                cycleStatus={cycleStatus}
              />
            ) : (
              <Statistics activeGroup={activeGroup} />
            )
          ) : memberTab === "mine" ? (
            <MemberHome enrollments={meEnrollments} onSwitch={() => setMeId(null)} />
          ) : memberTab === "calendar" ? (
            <Calendar groups={groups} meId={meId} />
          ) : (
            <MemberStatistics enrollments={meEnrollments} />
          )}
        </>
      )}

      {toast && (
        <div
          key={toast.id}
          role="status"
          style={{
            position: "fixed",
            left: "50%",
            bottom: 22,
            transform: "translateX(-50%)",
            zIndex: 1000,
            maxWidth: "min(92vw, 420px)",
            background: toast.kind === "error" ? "#B5482F" : "#1C2321",
            color: "#F7F5F0",
            padding: "10px 16px",
            borderRadius: 9,
            fontSize: 13,
            fontWeight: 500,
            boxShadow: "0 8px 20px rgba(28,35,33,0.25)",
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function Landing({ session, isAdmin, authError, onSignIn, onSignOut, onContinueAsStudent }) {
  const signedInNotAdmin = session && !isAdmin;

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, background: "#F7F5F0" }}>
      <div style={{ width: "100%", maxWidth: 360, textAlign: "center" }}>
        <div style={{ width: 46, height: 46, borderRadius: 11, background: "#2F5D50", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
          <User size={22} color="#F7F5F0" />
        </div>
        <h1 className="disp" style={{ fontSize: 26, fontWeight: 700, margin: "0 0 6px" }}>
          Recordy
        </h1>
        <p style={{ fontSize: 13.5, color: "#7A756A", margin: "0 0 28px" }}>Attendance tracking for classes and teams.</p>

        {authError && (
          <p style={{ fontSize: 12, color: "#B5482F", background: "#F5E6E1", borderRadius: 8, padding: "10px 12px", marginBottom: 16, textAlign: "left", wordBreak: "break-word" }}>
            Sign-in error: {authError}
          </p>
        )}

        {signedInNotAdmin && (
          <p style={{ fontSize: 12.5, color: "#B5482F", marginBottom: 16 }}>
            Signed in as {session.user.email}, but this account isn't an admin.
          </p>
        )}

        <button
          onClick={onContinueAsStudent}
          style={{ width: "100%", border: "none", background: "#2F5D50", color: "#F7F5F0", padding: "13px 16px", borderRadius: 9, fontSize: 14, fontWeight: 600, marginBottom: 10 }}
        >
          Continue as Student
        </button>

        {signedInNotAdmin ? (
          <button
            onClick={onSignOut}
            style={{ width: "100%", border: "1px solid #DAD6CC", background: "#FFFFFF", color: "#5C574C", padding: "13px 16px", borderRadius: 9, fontSize: 14, fontWeight: 600 }}
          >
            Sign out
          </button>
        ) : (
          <button
            onClick={onSignIn}
            style={{ width: "100%", border: "1px solid #DAD6CC", background: "#FFFFFF", color: "#1C2321", padding: "13px 16px", borderRadius: 9, fontSize: 14, fontWeight: 600 }}
          >
            Admin sign in with Google
          </button>
        )}
      </div>
    </div>
  );
}

function FullScreenMessage({ title, detail }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F7F5F0" }}>
      <div style={{ textAlign: "center" }}>
        <div className="disp" style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
          {title}
        </div>
        {detail && <div style={{ fontSize: 12.5, color: "#9B968A" }}>{detail}</div>}
      </div>
    </div>
  );
}
