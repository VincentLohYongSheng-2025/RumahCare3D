import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { ArrowRight, House, LogOut, Plus, Users } from "lucide-react";
import { Dashboard } from "./Dashboard";
import { completeDemo, demoHouse, loadDemo } from "../lib/demo";
import {
  cloud,
  completeCloud,
  createHouse,
  invalidCloudConfig,
  joinHouse,
  listHouseholds,
  loadCloud,
  message,
} from "../lib/supabase";
import type { Household } from "../features/chores/model";

function Auth({ onDemo }: { onDemo: () => void }) {
  const [register, setRegister] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cloud || pending) return;
    const fields = new FormData(event.currentTarget);
    const credentials = {
      email: String(fields.get("email")).trim(),
      password: String(fields.get("password")),
    };
    setPending(true);
    setError("");
    setFeedback("");
    try {
      const result = register
        ? await cloud.auth.signUp(credentials)
        : await cloud.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (!result.data.session)
        setFeedback("Check your email to confirm your account, then sign in.");
    } catch (error) {
      setError(message(error));
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="lobby">
      <div className="brand">
        <span className="brand-mark">
          <House size={20} />
        </span>
        RumahCare<span className="brand-3d">3D</span>
      </div>
      <section className="lobby-card">
        <h1>{register ? "Make yourself at home." : "Welcome home."}</h1>
        <p>Keep shared chores in one place.</p>
        <form onSubmit={submit}>
          <label>
            Email
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              required
              minLength={register ? 6 : undefined}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {feedback && <p role="status">{feedback}</p>}
          <button className="primary" disabled={pending}>
            {register ? "Create account" : "Sign in"} <ArrowRight size={17} />
          </button>
        </form>
        <button
          className="text-button"
          onClick={() => {
            setRegister(!register);
            setError("");
            setFeedback("");
          }}
        >
          {register
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </button>
        <button className="text-button" onClick={onDemo}>
          Explore the browser demo
        </button>
      </section>
    </main>
  );
}

function CloudHome({ onDemo }: { onDemo: () => void }) {
  const [houses, setHouses] = useState<Household[] | null>(null);
  const [selection, setSelection] = useState("");
  const [manage, setManage] = useState(false);
  const [joining, setJoining] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [invitation, setInvitation] = useState<{
    id: string;
    code: string;
  } | null>(null);

  async function refresh() {
    try {
      setHouses(await listHouseholds());
    } catch (error) {
      setError(message(error));
    }
  }
  useEffect(() => {
    let active = true;
    listHouseholds()
      .then((value) => {
        if (active) setHouses(value);
      })
      .catch((error) => {
        if (active) setError(message(error));
      });
    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    setError("");
    try {
      const result = await cloud?.auth.signOut({ scope: "local" });
      if (result?.error) throw result.error;
    } catch (error) {
      setError(message(error));
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("memberName")).trim();
    try {
      if (joining)
        setSelection(
          await joinHouse(String(fields.get("invite")).trim(), name),
        );
      else {
        const created = await createHouse(
          String(fields.get("houseName")).trim(),
          name,
        );
        setSelection(created.id);
        setInvitation(created);
      }
      setManage(false);
      await refresh();
    } catch (error) {
      setError(message(error));
    } finally {
      setPending(false);
    }
  }

  const house = houses?.find(({ id }) => id === selection) ?? houses?.[0];
  if (house && !manage) {
    return (
      <Dashboard
        key={house.id}
        house={house}
        load={loadCloud}
        complete={completeCloud}
        houses={houses ?? []}
        onHouse={setSelection}
        invitation={invitation?.id === house.id ? invitation.code : null}
        onManage={() => {
          setError("");
          setManage(true);
        }}
        onSignOut={signOut}
        error={error}
      />
    );
  }
  return (
    <main className="lobby">
      <div className="brand">
        <span className="brand-mark">
          <House size={20} />
        </span>
        RumahCare<span className="brand-3d">3D</span>
      </div>
      <section className="lobby-card">
        <h1>Set up a household</h1>
        {houses === null && !error && <p role="status">Loading households…</p>}
        {houses === null && error && (
          <button
            className="secondary"
            onClick={() => {
              setError("");
              void refresh();
            }}
          >
            Retry loading households
          </button>
        )}
        {houses !== null && (
          <>
            <div className="segmented setup-tabs">
              <button
                aria-pressed={!joining}
                onClick={() => {
                  setJoining(false);
                  setError("");
                }}
              >
                <Plus size={16} /> Create
              </button>
              <button
                aria-pressed={joining}
                onClick={() => {
                  setJoining(true);
                  setError("");
                }}
              >
                <Users size={16} /> Join
              </button>
            </div>
            <form onSubmit={submit} key={String(joining)}>
              <label>
                Your display name
                <input
                  name="memberName"
                  required
                  maxLength={60}
                  autoComplete="nickname"
                />
              </label>
              {joining ? (
                <label>
                  Invitation code
                  <input
                    name="invite"
                    required
                    spellCheck={false}
                    autoComplete="off"
                  />
                </label>
              ) : (
                <label>
                  Household name
                  <input name="houseName" required maxLength={60} />
                </label>
              )}
              <button className="primary" disabled={pending}>
                {joining ? "Join household" : "Create household"}{" "}
                <ArrowRight size={17} />
              </button>
            </form>
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {house && (
          <button
            className="text-button"
            onClick={() => {
              setManage(false);
              setError("");
            }}
          >
            Back to {house.name}
          </button>
        )}
        <button className="text-button" onClick={onDemo}>
          Explore the browser demo
        </button>
        <button className="text-button" onClick={signOut}>
          <LogOut size={16} /> Sign out
        </button>
      </section>
    </main>
  );
}

export function App() {
  const [session, setSession] = useState<Session | null | undefined>(
    cloud ? undefined : null,
  );
  const [demo, setDemo] = useState(!cloud);

  useEffect(() => {
    if (!cloud) return;
    const { data } = cloud.auth.onAuthStateChange((_event, current) =>
      setSession(current),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  if (demo)
    return (
      <Dashboard
        house={demoHouse}
        demo
        load={loadDemo}
        complete={completeDemo}
        onSignOut={cloud ? () => setDemo(false) : undefined}
        error={
          invalidCloudConfig
            ? "Shared mode needs a Supabase URL and a public publishable key."
            : undefined
        }
      />
    );
  if (session === undefined)
    return (
      <main className="lobby" role="status">
        Loading your session…
      </main>
    );
  return session ? (
    <CloudHome key={session.user.id} onDemo={() => setDemo(true)} />
  ) : (
    <Auth onDemo={() => setDemo(true)} />
  );
}
