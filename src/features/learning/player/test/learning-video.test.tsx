import { createRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { LearningItemData } from "@/lib/contracts/course";
import { LearningVideo } from "../learning-video";
import { reading, resume } from "../../shared/test/learning.fixture";

afterEach(cleanup);
const videoItem: Extract<LearningItemData, { type: "VIDEO" }> = {
  ...reading,
  type: "VIDEO",
  videoUrl: "https://media.example.test/lesson.mp4",
  durationSeconds: 300,
};

it("restores a checkpoint and clips it to the actual media duration", () => {
  const videoRef = createRef<HTMLVideoElement>();
  render(
    <LearningVideo
      item={videoItem}
      resume={{ ...resume, positionSeconds: 125 }}
      contentVersion={1}
      videoRef={videoRef}
      onSave={vi.fn()}
    />,
  );
  Object.defineProperty(videoRef.current!, "duration", {
    value: 90,
    configurable: true,
  });
  fireEvent.loadedMetadata(videoRef.current!);
  expect(videoRef.current!.currentTime).toBe(90);
});
it("ignores a checkpoint from another enrollment content version", () => {
  const videoRef = createRef<HTMLVideoElement>();
  render(
    <LearningVideo
      item={videoItem}
      resume={{ ...resume, contentVersion: 2, positionSeconds: 125 }}
      contentVersion={1}
      videoRef={videoRef}
      onSave={vi.fn()}
    />,
  );
  fireEvent.loadedMetadata(videoRef.current!);
  expect(videoRef.current!.currentTime).toBe(0);
});
it("saves on pause and shows a useful message when media fails", () => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const videoRef = createRef<HTMLVideoElement>();
  render(
    <LearningVideo
      item={videoItem}
      resume={null}
      contentVersion={1}
      videoRef={videoRef}
      onSave={onSave}
    />,
  );
  fireEvent.pause(videoRef.current!);
  expect(onSave).toHaveBeenCalledTimes(1);
  fireEvent.error(videoRef.current!);
  expect(screen.getByRole("alert")).toHaveTextContent("Chưa tải được video");
});
