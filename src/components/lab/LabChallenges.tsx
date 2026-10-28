"use client";

// Live challenges. Every project change re-checks each star; earned
// stars are merged into local storage and, for signed-in users, the
// Firestore `lab.stars` map. XP only pays out for NEW stars.

import { useEffect, useMemo, useState } from "react";
import {
  LAB_CHALLENGES,
  LAB_RECREATE_TASKS,
  evaluateStars,
  starCount,
} from "@/lib/lab/challenges";
import { useLab } from "@/lib/lab/store";
import type { LabChallenge, LabCompileResult, LabRecreateTask } from "@/lib/lab/types";

interface LabChallengesProps {
  compiled: LabCompileResult;
}

type PanelTab = "challenges" | "recreate";
type Track = "core" | "oop";

function Stars({
  task,
  earned,
}: {
  task: LabChallenge | LabRecreateTask;
  earned: boolean[];
}) {
  const count = earned.filter(Boolean).length;
  return (
    <div className="lab-stars-block">
      <p className="lab-stars-count" aria-label={`${count} of 3 stars earned`}>
        <span aria-hidden>
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={`lab-star ${earned[index] ? "is-on" : ""}`}
            >
              ★
            </span>
          ))}
        </span>
        <span>
          {count}/3 stars
        </span>
      </p>
      <ul className="lab-star-list">
        {task.stars.map((star, index) => (
          <li key={star.label} className={earned[index] ? "is-on" : ""}>
            <span aria-hidden>{earned[index] ? "✓" : "○"}</span>
            <span>{star.label}</span>
            <span className="sr-only">
              {earned[index] ? " — earned" : " — not yet"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LabChallenges({ compiled }: LabChallengesProps) {
  const project = useLab((state) => state.project);
  const stars = useLab((state) => state.stars);
  const awardStars = useLab((state) => state.awardStars);
  const [panel, setPanel] = useState<PanelTab>("challenges");
  const [track, setTrack] = useState<Track>("core");
  const [recreateId, setRecreateId] = useState<string>(
    LAB_RECREATE_TASKS[0]?.id ?? ""
  );

  const earnedById = useMemo(() => {
    const map: Record<string, boolean[]> = {};
    for (const challenge of LAB_CHALLENGES) {
      map[challenge.id] = evaluateStars(challenge, project, compiled);
    }
    for (const task of LAB_RECREATE_TASKS) {
      map[task.id] = evaluateStars(task, project, compiled);
    }
    return map;
  }, [project, compiled]);

  useEffect(() => {
    for (const [id, earned] of Object.entries(earnedById)) {
      awardStars(id, earned);
    }
  }, [earnedById, awardStars]);

  const visible = LAB_CHALLENGES.filter(
    (challenge) => (challenge.track ?? "core") === track
  );
  const selectedRecreate =
    LAB_RECREATE_TASKS.find((task) => task.id === recreateId) ??
    LAB_RECREATE_TASKS[0];

  const totalMask = Object.values(stars);
  const earnedStars = totalMask.reduce((sum, mask) => sum + starCount(mask), 0);
  const possible =
    LAB_CHALLENGES.length * 3 + LAB_RECREATE_TASKS.length * 3;

  return (
    <section className="lab-challenges" aria-label="Challenges and star progress">
      <div className="lab-panel-head">
        <div>
          <h2 className="lab-panel-title">Challenges</h2>
          <p className="lab-panel-sub">
            {earnedStars}/{possible} stars · XP for every new star.
          </p>
        </div>
        <div className="lab-star-total" aria-label={`${earnedStars} stars earned`}>
          <span aria-hidden>★</span> {earnedStars}
        </div>
      </div>

      <div className="lab-tabs" role="tablist" aria-label="Challenge sections">
        <button
          type="button"
          role="tab"
          aria-selected={panel === "challenges"}
          className={`lab-tab ${panel === "challenges" ? "is-active" : ""}`}
          onClick={() => setPanel("challenges")}
        >
          Missions
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={panel === "recreate"}
          className={`lab-tab ${panel === "recreate" ? "is-active" : ""}`}
          onClick={() => setPanel("recreate")}
        >
          Recreate it
        </button>
      </div>

      {panel === "challenges" ? (
        <>
          <div className="lab-track-toggle" role="group" aria-label="Challenge track">
            <button
              type="button"
              className={`lab-track-btn ${track === "core" ? "is-active" : ""}`}
              aria-pressed={track === "core"}
              onClick={() => setTrack("core")}
            >
              Core
            </button>
            <button
              type="button"
              className={`lab-track-btn ${track === "oop" ? "is-active" : ""}`}
              aria-pressed={track === "oop"}
              onClick={() => setTrack("oop")}
            >
              Objects
            </button>
          </div>

          <div className="lab-challenge-list">
            {visible.map((challenge) => {
              const earned = earnedById[challenge.id] ?? [false, false, false];
              return (
                <article className="lab-challenge" key={challenge.id}>
                  <div className="lab-challenge-head">
                    <h3>{challenge.title}</h3>
                    <span
                      className="lab-challenge-count"
                      aria-label={`${earned.filter(Boolean).length} of 3 stars`}
                    >
                      {[0, 1, 2].map((index) => (
                        <span
                          key={index}
                          aria-hidden
                          className={earned[index] ? "is-on" : ""}
                        >
                          ★
                        </span>
                      ))}
                    </span>
                  </div>
                  <p className="lab-challenge-prompt">{challenge.prompt}</p>
                  <Stars task={challenge} earned={earned} />
                  <details className="lab-hint">
                    <summary>Need a hint?</summary>
                    <p>{challenge.hint}</p>
                  </details>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="lab-recreate-pills" role="tablist" aria-label="Recreate tasks">
            {LAB_RECREATE_TASKS.map((task) => (
              <button
                key={task.id}
                type="button"
                role="tab"
                aria-selected={selectedRecreate?.id === task.id}
                className={`lab-pill ${
                  selectedRecreate?.id === task.id ? "is-active" : ""
                }`}
                onClick={() => setRecreateId(task.id)}
              >
                {task.title.replace("Recreate: the ", "")}
              </button>
            ))}
          </div>

          {selectedRecreate && (
            <article className="lab-challenge lab-recreate">
              <h3>{selectedRecreate.title}</h3>
              <p className="lab-challenge-prompt">{selectedRecreate.prompt}</p>
              <div
                className="lab-recreate-picture"
                // Trusted, local SVG constant from challenges.ts — no user HTML.
                dangerouslySetInnerHTML={{ __html: selectedRecreate.picture }}
              />
              <Stars
                task={selectedRecreate}
                earned={earnedById[selectedRecreate.id] ?? [false, false, false]}
              />
              <details className="lab-hint">
                <summary>Need a hint?</summary>
                <p>{selectedRecreate.hint}</p>
              </details>
            </article>
          )}
        </>
      )}

      <p className="lab-challenge-foot">
        Stars save automatically. Signed in? They sync to your BlissPlay
        account.
      </p>
    </section>
  );
}
