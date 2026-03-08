"use client";

import { useEffect, useState, useRef } from "react";
import {
  SavedScript,
  getSavedScripts,
  deleteScript,
  downloadScript,
  downloadAllScripts,
  importScripts,
} from "@/lib/script-storage";

interface ScriptHistoryProps {
  onReplay: (script: SavedScript) => void;
}

export default function ScriptHistory({ onReplay }: ScriptHistoryProps) {
  const [scripts, setScripts] = useState<SavedScript[]>([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    const data = await getSavedScripts();
    setScripts(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    await deleteScript(id);
    await load();
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const count = await importScripts(file);
      if (count > 0) await load();
      alert(`${count}件のネタをインポートしました`);
    } catch {
      alert("インポートに失敗しました。JSONファイルを確認してください。");
    }
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (loading) return null;

  return (
    <div className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-700">保存したネタ</h3>
        <div className="flex gap-2">
          {/* Import */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50"
          >
            インポート
          </button>
          {/* Download all */}
          {scripts.length > 0 && (
            <button
              onClick={() => downloadAllScripts(scripts)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50"
            >
              全件ダウンロード
            </button>
          )}
        </div>
      </div>

      {scripts.length === 0 ? (
        <p className="text-sm text-gray-400">
          保存したネタはありません。漫才終了後に「このネタを保存する」で保存できます。
        </p>
      ) : (
        <div className="space-y-2">
          {scripts.map((script) => (
            <div
              key={script.id}
              className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3 shadow-sm"
            >
              <button
                onClick={() => onReplay(script)}
                className="flex items-center gap-3 text-left transition-colors hover:text-amber-700"
              >
                <span className="text-2xl">{script.scenarioEmoji}</span>
                <div>
                  <div className="font-medium text-gray-800">
                    {script.scenarioTitle}
                  </div>
                  <div className="text-xs text-gray-400">
                    {script.lines.length}行 ・{" "}
                    {new Date(script.savedAt).toLocaleDateString("ja-JP")}
                  </div>
                </div>
              </button>
              <div className="flex gap-1">
                <button
                  onClick={() => downloadScript(script)}
                  className="rounded px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-blue-50 hover:text-blue-500"
                  title="ダウンロード"
                >
                  DL
                </button>
                <button
                  onClick={() => handleDelete(script.id)}
                  className="rounded px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
                >
                  削除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
