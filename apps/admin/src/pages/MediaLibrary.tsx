import React, { useEffect, useState } from 'react';
import {
  Copy,
  Check,
  Search,
  Upload,
  HardDrive,
  Maximize2,
  FileText,
} from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { useAdminStats } from '../context/AdminStatsContext';
import { useAuth } from '../context/AuthContext';
import { ApiError, mediaApi, type ApiMedia } from '../lib/api';

export const MediaLibrary: React.FC = () => {
  const { refreshStats } = useAdminStats();
  const { hasPermission } = useAuth();
  const canUpload = hasPermission('media', 'create');
  const [mediaList, setMediaList] = useState<ApiMedia[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<ApiMedia | null>(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadMedia = async () => {
    try {
      const res = await mediaApi.list();
      setMediaList(res.media);
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        setFeedback(err.message);
      }
    }
  };

  useEffect(() => {
    loadMedia();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const { media } = await mediaApi.uploadFile(file);
      setMediaList((prev) => [media, ...prev]);
      refreshStats();
    } catch (err) {
      setFeedback(err instanceof ApiError ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const filteredMedia = mediaList.filter(
    (m) =>
      m.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.alt.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const copyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${Math.round(bytes / 1024)} KB`;
  };

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Media Asset Library
            </h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              {mediaList.length} Assets in PostgreSQL
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Original high-resolution imagery preserved in <code className="text-[#29271F] font-mono">backups/media-assets/</code> and catalogued in PostgreSQL.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canUpload && (
            <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs">
              <Upload className="h-4 w-4 stroke-[2.5]" />
              <span>{uploading ? 'Uploading...' : 'Upload Asset'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                className="hidden"
                disabled={uploading}
                onChange={handleUpload}
              />
            </label>
          )}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] px-4 py-2.5 text-xs text-[#A33E32]">
          {feedback}
        </div>
      )}

      {/* Search and Storage Status bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
          <input
            type="text"
            placeholder="Search assets by filename or alt description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60] transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3.5 py-2 text-xs text-[#746B60]">
          <HardDrive className="h-4 w-4 text-[#647332]" />
          <span>Storage: <strong className="text-[#29271F]">Local Monorepo / S3-ready</strong></span>
        </div>
      </div>

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredMedia.map((media) => (
          <div
            key={media.id}
            className="group rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden transition-all duration-200 hover:border-[#8E8476] hover:shadow-md flex flex-col justify-between"
          >
            {/* Visual preview box */}
              <div
                onClick={() => setSelectedMedia(media)}
                className="relative aspect-video w-full bg-[#F2EEE7] overflow-hidden cursor-pointer flex items-center justify-center border-b border-[#E8E2D8]"
              >
                {media.mimeType.startsWith('video/') ? (
                  <video
                    src={media.url}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={media.url}
                    alt={media.alt}
                    className="h-full w-full object-cover"
                  />
                )}

              {/* View Overlay Button */}
              <div className="absolute inset-0 bg-[#29271F]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <span className="rounded-xl bg-[#FFFDFC] border border-[#DDD6CB] px-3 py-1.5 text-xs font-semibold text-[#29271F] flex items-center gap-1.5 shadow-sm">
                  <Maximize2 className="h-3.5 w-3.5 text-[#915C27]" />
                  Inspect Asset
                </span>
              </div>
            </div>

            {/* Metadata Body */}
            <div className="p-3.5 space-y-2">
              <div>
                <p className="font-bold text-[#29271F] text-xs truncate" title={media.filename}>
                  {media.filename}
                </p>
                <p className="text-[11px] text-[#746B60] line-clamp-1 mt-0.5" title={media.alt}>
                  {media.alt}
                </p>
              </div>

              <div className="flex items-center justify-between text-[10px] text-[#746B60] border-t border-[#E8E2D8] pt-2">
                <span className="font-medium">{formatFileSize(media.filesize)}</span>
                <span className="rounded bg-[#F2EEE7] px-1.5 py-0.2 text-[#514A41] font-mono border border-[#DDD6CB]">
                  {media.mimeType}
                </span>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="border-t border-[#E8E2D8] bg-[#FAF8F4] p-2.5 flex items-center justify-between gap-2">
              <button
                onClick={() => copyUrl(media.id, media.url)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] py-1.5 text-[11px] font-semibold text-[#514A41] hover:bg-[#F2EEE7] hover:text-[#29271F] transition-colors"
              >
                {copiedId === media.id ? (
                  <>
                    <Check className="h-3 w-3 text-[#505C28]" />
                    <span className="text-[#505C28]">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-[#746B60]" />
                    <span>Copy API URL</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setSelectedMedia(media)}
                className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-1.5 text-[#746B60] hover:text-[#29271F] hover:bg-[#F2EEE7]"
                title="View Full Metadata"
              >
                <FileText className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Media Detail Modal */}
      {selectedMedia && (
        <Modal
          isOpen={!!selectedMedia}
          onClose={() => setSelectedMedia(null)}
          title={`Media Details: ${selectedMedia.filename}`}
          subtitle={`Database UUID: ${selectedMedia.id}`}
          maxWidth="2xl"
        >
          <div className="space-y-4 text-xs text-[#29271F]">
            {/* Visual Box */}
            <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 flex flex-col items-center justify-center text-center">
              {selectedMedia.mimeType.startsWith('video/') ? (
                <video
                  src={selectedMedia.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-72 w-full rounded-xl border border-[#DDD6CB] bg-[#12150c] mb-3"
                />
              ) : (
                <img
                  src={selectedMedia.url}
                  alt={selectedMedia.alt}
                  className="max-h-72 rounded-xl object-contain border border-[#DDD6CB] mb-3"
                />
              )}
              <h4 className="text-base font-bold text-[#29271F]">{selectedMedia.filename}</h4>
              <p className="text-xs text-[#746B60] mt-1 max-w-md">{selectedMedia.alt}</p>
            </div>

            {/* Properties Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5">
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Dimensions</span>
                <p className="font-semibold text-[#29271F] mt-0.5">
                  {selectedMedia.width && selectedMedia.height ? `${selectedMedia.width} × ${selectedMedia.height} px` : 'Auto'}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">File Size</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{formatFileSize(selectedMedia.filesize)} ({selectedMedia.filesize.toLocaleString()} bytes)</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Content Type</span>
                <p className="font-semibold text-[#29271F] mt-0.5 font-mono">{selectedMedia.mimeType}</p>
              </div>
              <div className="col-span-2 sm:col-span-3">
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">API Delivery Endpoint URL</span>
                <p className="font-mono text-[#915C27] text-xs bg-[#FFFDFC] p-2.5 rounded-xl mt-1 border border-[#DDD6CB] select-all font-semibold">
                  {selectedMedia.url}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-4">
              <span className="text-[11px] text-[#746B60]">
                Created: {selectedMedia.createdAt ? new Date(selectedMedia.createdAt).toLocaleString() : 'Unknown'}
              </span>
              <button
                onClick={() => setSelectedMedia(null)}
                className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
