import { useEffect, useState } from "react";
import { cloud } from "./cloud";
export function Duel({
  student,
  start,
}: {
  student: string;
  start: (id: string, room: string) => void;
}) {
  const [room, set] = useState(""),
    [message, status] = useState("");
  useEffect(() => {
    if (!room || !cloud) return;
    const timer = setInterval(async () => {
      const { data } = await cloud!
        .from("duels")
        .select()
        .eq("id", room)
        .single();
      if (data?.guest) start(data.challenge, room);
    }, 2500);
    return () => clearInterval(timer);
  }, [room, start]);
  if (student === "demo")
    return (
      <p>Sign in to race a classmate. Demo sessions stay on this device.</p>
    );
  return (
    <form
      className="race"
      onSubmit={async (e) => {
        e.preventDefault();
        const id = String(new FormData(e.currentTarget).get("room")).trim();
        if (!cloud) return;
        if (id) {
          const { error } = await cloud.rpc("race", {
            room: id,
            finish: false,
          });
          if (error) return status(error.message);
          set(id);
        } else {
          const { data, error } = await cloud
            .from("duels")
            .insert({ challenge: "pairs" })
            .select()
            .single();
          if (error) return status(error.message);
          set(data.id);
        }
      }}
    >
      {room ? (
        <p>
          Waiting for both players. Share this room code <code>{room}</code>
        </p>
      ) : (
        <>
          <input
            name="room"
            aria-label="Room code"
            placeholder="Room code (blank to host)"
          />
          <button>Join or host</button>
        </>
      )}
      <span role="status">{message}</span>
    </form>
  );
}
