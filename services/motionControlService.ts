type FaceReplaceInput = {
  frameImage: File;
  targetFaceImage: File;
  blendStrength?: number;
};

type FaceReplaceResponse = {
  url: string;
  format: "png" | "jpg";
  taskId?: string;
};

type MotionControlInput = {
  characterImage: File;
  motionVideo: File;
  mode: "image" | "video";
  prompt?: string;
  motionStrength?: number;
};

type MotionControlResponse = {
  videoUrl?: string;
  taskId?: string;
  status?: string;
  providerResponse?: unknown;
  message?: string;
};

export async function replaceFace({
  frameImage,
  targetFaceImage,
  blendStrength = 80
}: FaceReplaceInput): Promise<FaceReplaceResponse> {
  const payload = new FormData();
  payload.append("frame_image", frameImage);
  payload.append("target_face_image", targetFaceImage);
  payload.append("blend_strength", String(Math.min(100, Math.max(0, blendStrength))));
  payload.append("quality", "high");
  payload.append("format", "png");

  const response = await fetch("/api/v1/face-replace", {
    method: "POST",
    body: payload
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to replace face.");
  }

  return data;
}

export async function generateMotionControlVideo({
  characterImage,
  motionVideo,
  mode,
  prompt,
  motionStrength = 80
}: MotionControlInput): Promise<MotionControlResponse> {
  const payload = new FormData();
  payload.append("character_image", characterImage);
  payload.append("motion_video", motionVideo);
  payload.append("mode", mode);
  payload.append("motion_strength", String(Math.min(100, Math.max(0, motionStrength))));

  if (prompt?.trim()) {
    payload.append("prompt", prompt.trim());
  }

  const response = await fetch("/api/v1/motion-control", {
    method: "POST",
    body: payload
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? "Unable to generate motion control video.");
  }

  return data;
}
