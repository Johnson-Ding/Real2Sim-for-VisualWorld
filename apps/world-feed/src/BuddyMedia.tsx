import { useEffect, useRef, useState } from "react";
import { Camera, Square, X } from "lucide-react";

type Kind = "image" | "audio";
export type Menu = "tools" | Kind;
export type Attachment = { file: Blob; kind: Kind; id: number };
let nextId = 0;

function Preview({ item, remove }: { item: Attachment; remove?: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    const src = URL.createObjectURL(item.file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [item.file]);
  const name = item.kind === "image" ? "图片" : "录音";
  return (
    <div className="buddy-preview">
      {error ? (
        <small>无法预览这份{name}</small>
      ) : (
        url &&
        (item.kind === "image" ? (
          <img src={url} alt="图片附件" onError={() => setError(true)} />
        ) : (
          <audio
            controls
            preload="metadata"
            src={url}
            aria-label="录音附件"
            onError={() => setError(true)}
          />
        ))
      )}
      {remove && (
        <button type="button" aria-label={"移除" + name} onClick={remove}>
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function Attachments({
  items,
  remove,
}: {
  items: Attachment[];
  remove?: (id: number) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const files = row.current;
    if (files && remove) files.scrollLeft = files.scrollWidth;
  }, [items.length]);
  if (!items.length) return null;
  return (
    <div
      ref={row}
      className="buddy-files"
      aria-label={remove ? "待发送附件" : "本次提问的附件"}
    >
      {items.map((item) => (
        <Preview
          key={item.id}
          item={item}
          remove={remove && (() => remove(item.id))}
        />
      ))}
    </div>
  );
}

function Capture({
  kind,
  cancel,
  choose,
  add,
}: {
  kind: Kind;
  cancel: () => void;
  choose: () => void;
  add: (file: Blob) => void;
}) {
  const camera = kind === "image";
  const video = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [phase, setPhase] = useState<"opening" | "ready" | "saving" | "error">(
    "opening",
  );
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let active = true;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    function release() {
      window.clearInterval(timer);
      const mic = recorder.current;
      if (mic?.state === "recording") mic.stop();
      stream?.getTracks().forEach((t) => t.stop());
    }
    function fail() {
      if (!active) return;
      active = false;
      release();
      setPhase("error");
    }
    async function open() {
      try {
        if (!camera && !window.MediaRecorder) return fail();
        stream = await navigator.mediaDevices.getUserMedia(
          camera
            ? { video: { facingMode: { ideal: "environment" } } }
            : { audio: true },
        );
        if (!active) return release();
        const track = stream.getTracks()[0];
        track.onended = fail;
        if (camera) {
          video.current!.srcObject = stream;
          await video.current!.play();
        } else {
          const chunks: Blob[] = [];
          const mic = new MediaRecorder(stream);
          recorder.current = mic;
          mic.ondataavailable = (e) => {
            if (e.data.size) chunks.push(e.data);
          };
          mic.onerror = fail;
          mic.onstop = () => {
            if (!active) return;
            release();
            if (!chunks.length) return fail();
            add(new Blob(chunks, { type: mic.mimeType || chunks[0].type }));
          };
          mic.start();
          const start = Date.now();
          timer = window.setInterval(
            () => setSeconds(Math.floor((Date.now() - start) / 1000)),
            500,
          );
        }
        if (active) setPhase("ready");
      } catch {
        fail();
      }
    }
    void open();
    window.addEventListener("pagehide", fail);
    return () => {
      active = false;
      window.removeEventListener("pagehide", fail);
      release();
    };
  }, [kind]);

  function finish() {
    setPhase("saving");
    if (!camera) {
      recorder.current?.stop();
      return;
    }
    const frame = video.current!;
    const canvas = document.createElement("canvas");
    canvas.width = frame.videoWidth;
    canvas.height = frame.videoHeight;
    canvas.getContext("2d")!.drawImage(frame, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!video.current) return;
        if (blob) add(blob);
        else cancel();
      },
      "image/jpeg",
      0.92,
    );
  }
  const device = camera ? "相机" : "麦克风";
  return (
    <div className="buddy-capture">
      {camera && phase !== "error" && (
        <video muted playsInline ref={video} hidden={phase !== "ready"} />
      )}
      <div role="status">
        {phase === "error"
          ? device + "不可用"
          : phase === "opening"
            ? "正在打开" + device + "…"
            : phase === "saving"
              ? "正在保存…"
              : !camera && (
                  <>
                    录音中 {Math.floor(seconds / 60)}:
                    {String(seconds % 60).padStart(2, "0")}
                  </>
                )}
      </div>
      <div>
        <button type="button" onClick={cancel}>
          取消
        </button>
        {phase === "ready" ? (
          <button type="button" className="primary" onClick={finish}>
            {camera ? (
              <>
                <Camera size={16} />
                拍下照片
              </>
            ) : (
              <>
                <Square size={13} fill="currentColor" />
                结束录音
              </>
            )}
          </button>
        ) : (
          phase !== "saving" && (
            <button type="button" onClick={choose}>
              {camera ? "选择图片文件" : "选择音频文件"}
            </button>
          )
        )}
      </div>
    </div>
  );
}

export function MediaMenu({
  add,
  mode,
  setMode,
  close,
}: {
  mode: Menu;
  setMode: (kind: Kind) => void;
  add: (item: Attachment) => void;
  close: () => void;
}) {
  const [error, setError] = useState("");
  const image = useRef<HTMLInputElement>(null);
  const audio = useRef<HTMLInputElement>(null);
  function attach(file: Blob, type: Kind) {
    if (
      !file.size ||
      !file.type.startsWith(type + "/") ||
      file.type === "image/svg+xml"
    ) {
      setError(type === "image" ? "请选择有效的照片。" : "请选择有效的音频。");
      return;
    }
    add({ file, kind: type, id: ++nextId });
    close();
  }
  function picker(type: Kind) {
    return (
      <input
        type="file"
        hidden
        ref={type === "image" ? image : audio}
        accept={type + "/*"}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) attach(file, type);
        }}
      />
    );
  }
  return (
    <div className="buddy-menu">
      {picker("image")}
      {picker("audio")}
      {mode !== "tools" ? (
        <Capture
          kind={mode}
          cancel={close}
          choose={() => (mode === "image" ? image : audio).current?.click()}
          add={(file) => attach(file, mode)}
        />
      ) : (
        <div className="buddy-tools" role="group" aria-label="选择附件">
          <button
            type="button"
            onClick={() => {
              setError("");
              setMode("image");
            }}
          >
            拍照
          </button>
          <button type="button" onClick={() => image.current?.click()}>
            选图片
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setMode("audio");
            }}
          >
            录音
          </button>
        </div>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
