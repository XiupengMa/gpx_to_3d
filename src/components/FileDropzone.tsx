import { useCallback, useRef, useState } from "react";
import "./FileDropzone.css";

interface FileDropzoneProps {
  onFile: (file: File) => void;
  error: string | null;
}

export function FileDropzone({ onFile, error }: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      onFile(files[0]);
    },
    [onFile],
  );

  return (
    <div
      className={`dropzone ${isDragging ? "dragging" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".gpx,.fit"
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
      <p className="dropzone-title">Drop a .gpx or .fit file here</p>
      <p className="dropzone-subtitle">or click to browse</p>
      {error && <p className="dropzone-error">{error}</p>}
    </div>
  );
}
