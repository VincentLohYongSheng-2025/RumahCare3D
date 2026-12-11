import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Bath,
  BedDouble,
  Box,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  CookingPot,
  History,
  House,
  LayoutGrid,
  List,
  LogOut,
  Plus,
  Sofa,
  UserRound,
} from "lucide-react";
import {
  formatCompletion,
  formatDue,
  roomKeys,
  roomStatus,
  statusLabels,
  taskStatus,
  type CompleteTask,
  type Household,
  type LoadHouse,
  type Room,
  type Snapshot,
  type Status,
  type Task,
} from "../features/chores/model";
import { message } from "../lib/supabase";
import { SceneBoundary } from "../features/house/SceneBoundary";

const HouseScene = lazy(() => import("../features/house/HouseScene"));
const icons = {
  kitchen: CookingPot,
  bathroom: Bath,
  bedroom: BedDouble,
  living_room: Sofa,
};

export type RoomView = Room & { status: Status; count: number };

function Badge({
  status,
  upcoming = false,
}: {
  status: Status;
  upcoming?: boolean;
}) {
  return (
    <span className={`badge ${status}`}>
      <i />
      {upcoming && status === "clear" ? "Upcoming" : statusLabels[status]}
    </span>
  );
}

function RoomButton({
  room,
  selected,
  choose,
}: {
  room: RoomView;
  selected: boolean;
  choose: (id: string) => void;
}) {
  const Icon = icons[room.template_key];
  return (
    <button
      className="room-card"
      aria-pressed={selected}
      onClick={() => choose(room.id)}
    >
      <span className={`room-icon ${room.template_key}`}>
        <Icon size={22} strokeWidth={1.75} />
      </span>
      <strong>{room.display_name}</strong>
      <span className="caption">
        {room.count} {room.count === 1 ? "chore" : "chores"}
      </span>
      <Badge status={room.status} />
    </button>
  );
}

function ChoreCard({
  task,
  snapshot,
  now,
  pending,
  complete,
}: {
  task: Task;
  snapshot: Snapshot;
  now: Date;
  pending: string | null;
  complete: (task: Task) => void;
}) {
  const status = taskStatus(task.due_at, now);
  return (
    <article className="chore-card">
      <Badge status={status} upcoming />
      <h3>{task.title}</h3>
      <dl className="task-details">
        <div>
          <dt>
            <CalendarDays size={15} /> Due
          </dt>
          <dd>{formatDue(task.due_at)}</dd>
        </div>
        <div>
          <dt>
            <UserRound size={15} /> Assignee
          </dt>
          <dd>
            {task.assigned_user_id
              ? (snapshot.names[task.assigned_user_id] ?? "Housemate")
              : "Unassigned"}
          </dd>
        </div>
        <div>
          <dt>
            <Clock3 size={15} /> Estimate
          </dt>
          <dd>{task.estimated_minutes} min</dd>
        </div>
      </dl>
      {status !== "clear" && (
        <button
          className="primary complete"
          disabled={pending !== null}
          onClick={() => complete(task)}
        >
          <Check size={16} />{" "}
          {pending === task.id ? "Saving…" : "Mark complete"}
        </button>
      )}
      {task.interval_days !== null && (
        <p className="repeat">
          Repeats every {task.interval_days}{" "}
          {task.interval_days === 1 ? "day" : "days"}
        </p>
      )}
    </article>
  );
}

type Props = {
  house: Household;
  load: LoadHouse;
  complete: CompleteTask;
  demo?: boolean;
  houses?: Household[];
  onHouse?: (id: string) => void;
  invitation?: string | null;
  onManage?: () => void;
  onSignOut?: () => void;
  error?: string;
};

export function Dashboard({
  house,
  load,
  complete,
  demo,
  houses,
  onHouse,
  invitation,
  onManage,
  onSignOut,
  error,
}: Props) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [selected, setSelected] = useState("");
  const [view, setView] = useState<"model" | "list">(() =>
    matchMedia("(prefers-reduced-motion: reduce), (max-width: 700px)").matches
      ? "list"
      : "model",
  );
  const [page, setPage] = useState<"overview" | "activity">("overview");
  const [pending, setPending] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(() => new Date());
  const [revision, setRevision] = useState(0);
  const [sceneFailed, setSceneFailed] = useState(false);
  const busy = useRef(false);
  const chorePanel = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    load(house.id)
      .then((value) => {
        if (active) setSnapshot(value);
      })
      .catch((error) => {
        if (active) setProblem(message(error));
      });
    return () => {
      active = false;
    };
  }, [house.id, load, revision]);
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const tasks = snapshot?.tasks.filter((task) => task.active) ?? [];
  const rooms = roomKeys.flatMap((key): RoomView[] => {
    const room = snapshot?.rooms.find((item) => item.template_key === key);
    if (!room) return [];
    const chores = tasks.filter((task) => task.room_id === room.id);
    return [{ ...room, count: chores.length, status: roomStatus(chores, now) }];
  });
  const room =
    rooms.find(({ id }) => id === selected) ??
    rooms.find((item) => item.template_key === "bathroom") ??
    rooms[0];
  const roomTasks = tasks
    .filter((item) => item.room_id === room?.id)
    .sort(
      (left, right) =>
        new Date(left.due_at).getTime() - new Date(right.due_at).getTime(),
    );
  const overdue = tasks.filter(
    (task) => taskStatus(task.due_at, now) === "overdue",
  ).length;
  const dueToday = tasks.filter(
    (task) => taskStatus(task.due_at, now) === "today",
  ).length;
  const due = overdue + dueToday;
  const showModel = view === "model" && !sceneFailed;
  const date = new Intl.DateTimeFormat("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "short",
    day: "numeric",
    month: "long",
  }).format(now);

  function choose(id: string) {
    setSelected(id);
    setNotice("");
  }
  async function finish(task: Task) {
    if (busy.current) return;
    busy.current = true;
    setPending(task.id);
    setNotice("");
    setProblem("");
    try {
      await complete(house.id, task);
      setNotice(`${task.title} completed.`);
      try {
        setSnapshot(await load(house.id));
        setNow(new Date());
      } catch {
        setProblem(
          "Completion saved. Refresh the household to see the updated schedule.",
        );
      }
    } catch (error) {
      setProblem(message(error));
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  return (
    <div className="shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className="sidebar" aria-label="App navigation">
        <div className="brand">
          <span className="brand-mark">
            <House size={19} strokeWidth={2.2} />
          </span>
          RumahCare<span className="brand-3d">3D</span>
        </div>
        <div className="side-content">
          <div className="side-label">HOUSEHOLD</div>
          <div className="house-picker">
            <span className="house-badge">
              <House size={17} />
            </span>
            {houses && houses.length > 1 ? (
              <select
                aria-label="Household"
                value={house.id}
                onChange={(event) => onHouse?.(event.target.value)}
              >
                {houses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            ) : (
              <strong>{house.name}</strong>
            )}
          </div>
          <nav aria-label="Household views">
            <button
              aria-current={page === "overview" ? "page" : undefined}
              onClick={() => setPage("overview")}
            >
              <LayoutGrid size={17} /> Overview
            </button>
            <button
              aria-current={page === "activity" ? "page" : undefined}
              onClick={() => setPage("activity")}
            >
              <History size={18} /> Activity
            </button>
          </nav>
          {onManage && (
            <button className="side-action" onClick={onManage}>
              <Plus size={17} /> Create or join
            </button>
          )}
        </div>
        <div className="sidebar-footer">
          {demo ? (
            <>
              <span className="avatar">MT</span>
              <span>
                <strong>Maya Tan</strong>
                <small>Demo housemate</small>
              </span>
            </>
          ) : (
            <span>
              <strong>Shared household</strong>
            </span>
          )}
          {onSignOut && (
            <button
              className="icon-button"
              aria-label={demo ? "Exit demo" : "Sign out"}
              onClick={onSignOut}
            >
              <LogOut size={17} />
            </button>
          )}
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <House size={16} />
            <ChevronRight size={13} />{" "}
            <span>{page === "overview" ? "Overview" : "Activity"}</span>
          </div>
          <div className="top-meta">
            {demo && (
              <span className="mode-pill">
                <i /> Browser demo
              </span>
            )}
            <span className="header-date">{date}</span>
          </div>
        </header>
        <main id="main" className="main-content">
          <div className="intro">
            <div>
              <h1>
                {page === "overview" ? "House overview" : "Household activity"}
              </h1>
              <p>
                {page === "overview"
                  ? "See what needs doing, room by room."
                  : "See who completed each chore and when."}
              </p>
            </div>
            {page === "overview" && snapshot && (
              <div className="due-summary">
                <span>
                  <i className="overdue-dot" /> {overdue} overdue
                </span>
                <span>
                  <i className="today-dot" /> {dueToday} due today
                </span>
              </div>
            )}
          </div>
          {demo && (
            <p className="demo-note">Demo progress stays in this browser.</p>
          )}
          {invitation && (
            <details className="invite">
              <summary>Invite a housemate</summary>
              <p>Share this private code within 7 days.</p>
              <code>{invitation}</code>
            </details>
          )}
          {(problem || error) && (
            <div className="error-row">
              <p role="alert" className="error">
                {problem || error}
              </p>
              {problem && (
                <button
                  className="secondary"
                  onClick={() => {
                    setProblem("");
                    setRevision((value) => value + 1);
                  }}
                >
                  Refresh household
                </button>
              )}
            </div>
          )}
          {!snapshot && !problem && <p role="status">Loading household…</p>}
          {snapshot && page === "overview" && (
            <>
              <div className="dashboard-grid">
                <section
                  className="house-panel"
                  aria-labelledby="house-view-heading"
                >
                  <div className="panel-header">
                    <div>
                      <h2 id="house-view-heading">Your house</h2>
                      <p>
                        {showModel
                          ? "Select a room to see its chores."
                          : "Choose a room from the list."}
                      </p>
                    </div>
                    <div className="segmented" aria-label="House view">
                      <button
                        aria-pressed={showModel}
                        disabled={sceneFailed}
                        onClick={() => setView("model")}
                      >
                        <Box size={15} /> 3D
                      </button>
                      <button
                        aria-pressed={!showModel}
                        onClick={() => setView("list")}
                      >
                        <List size={16} /> List
                      </button>
                    </div>
                  </div>
                  {showModel ? (
                    <div className="model-frame">
                      <SceneBoundary onError={() => setSceneFailed(true)}>
                        <Suspense
                          fallback={
                            <p role="status" className="scene-message">
                              Loading house model…
                            </p>
                          }
                        >
                          <HouseScene
                            rooms={rooms}
                            selected={room?.id}
                            choose={choose}
                            unavailable={() => setSceneFailed(true)}
                          />
                        </Suspense>
                      </SceneBoundary>
                    </div>
                  ) : (
                    <div className="list-view">
                      {sceneFailed && (
                        <p role="status">
                          3D is unavailable on this device. Select a room below.
                        </p>
                      )}
                      {rooms.map((item) => (
                        <RoomButton
                          key={item.id}
                          room={item}
                          selected={item.id === room?.id}
                          choose={choose}
                        />
                      ))}
                    </div>
                  )}
                  <div className="panel-footer">
                    <span>
                      <i className="overdue-dot" />
                      Overdue
                    </span>
                    <span>
                      <i className="today-dot" />
                      Due today
                    </span>
                    <span>
                      <i className="clear-dot" />
                      On track
                    </span>
                  </div>
                </section>

                <section
                  className="task-panel"
                  aria-labelledby="task-heading"
                  ref={chorePanel}
                  tabIndex={-1}
                >
                  <div className="panel-header">
                    <div>
                      <h2 id="task-heading">
                        {room?.display_name ?? "Room chores"}
                      </h2>
                      <p>
                        {roomTasks.length}{" "}
                        {roomTasks.length === 1 ? "chore" : "chores"} in this
                        room
                      </p>
                    </div>
                    {room && <Badge status={room.status} />}
                  </div>
                  <div className="task-list">
                    <p className="notice" role="status">
                      {notice}
                    </p>
                    {roomTasks.length === 0 && (
                      <p className="empty">No scheduled chores in this room.</p>
                    )}
                    {roomTasks.map((task) => (
                      <ChoreCard
                        key={task.id}
                        task={task}
                        snapshot={snapshot}
                        now={now}
                        pending={pending}
                        complete={finish}
                      />
                    ))}
                  </div>
                  <button
                    className="activity-link"
                    onClick={() => setPage("activity")}
                  >
                    View completion history <ArrowRight size={16} />
                  </button>
                </section>
              </div>
              {showModel && (
                <section
                  className="rooms-section"
                  aria-labelledby="rooms-heading"
                >
                  <div className="rooms-heading">
                    <h2 id="rooms-heading">Rooms</h2>
                    <span>
                      {due} {due === 1 ? "chore needs" : "chores need"}{" "}
                      attention
                    </span>
                  </div>
                  <div className="room-grid">
                    {rooms.map((item) => (
                      <RoomButton
                        key={item.id}
                        room={item}
                        selected={item.id === room?.id}
                        choose={choose}
                      />
                    ))}
                  </div>
                  <button
                    className="jump-tasks text-button"
                    onClick={() => {
                      chorePanel.current?.focus();
                      chorePanel.current?.scrollIntoView();
                    }}
                  >
                    Go to selected room chores <ArrowDown size={15} />
                  </button>
                </section>
              )}
            </>
          )}
          {snapshot && page === "activity" && (
            <section
              className="activity-panel"
              aria-labelledby="history-heading"
            >
              <div className="panel-header">
                <div>
                  <h2 id="history-heading">Completion history</h2>
                  <p>Most recent completions</p>
                </div>
                <History size={23} />
              </div>
              {snapshot.completions.length === 0 ? (
                <p className="empty">Completed chores will appear here.</p>
              ) : (
                <ul>
                  {snapshot.completions.map((event) => (
                    <li key={event.id}>
                      <span className="room-icon kitchen">
                        <Check size={19} />
                      </span>
                      <div>
                        <strong>
                          {snapshot.tasks.find(
                            (task) => task.id === event.task_id,
                          )?.title ?? "Chore"}
                        </strong>
                        <p>
                          {event.completed_by
                            ? (snapshot.names[event.completed_by] ??
                              "Housemate")
                            : "Former housemate"}
                        </p>
                      </div>
                      <time dateTime={event.completed_at}>
                        {formatCompletion(event.completed_at)}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
