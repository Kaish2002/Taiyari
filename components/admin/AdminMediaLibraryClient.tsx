'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Image as ImageIcon, 
  UploadCloud, 
  Search, 
  Trash2, 
  Copy, 
  Check, 
  ExternalLink, 
  Filter, 
  Folder, 
  FileText, 
  Grid, 
  List, 
  AlertCircle, 
  CheckCircle2, 
  X, 
  Eye, 
  RefreshCw,
  File
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { logAdminActivity } from '@/lib/admin/rbac';
import { MediaAsset } from '@/lib/types';
import { formatBytes, formatDate } from '@/lib/utils/formatters';

interface AdminMediaLibraryProps {
  isPickerMode?: boolean;
  onSelectAsset?: (url: string) => void;
  onClose?: () => void;
}

export function AdminMediaLibraryClient({
  isPickerMode = false,
  onSelectAsset,
  onClose,
}: AdminMediaLibraryProps) {
  const { user, isSuperAdmin, isAdmin } = useAuth();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'document'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMediaAssets();
  }, []);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const fetchMediaAssets = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.storage.from('public-assets').list('', {
        limit: 100,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' },
      });

      if (error) throw error;

      const loadedAssets: MediaAsset[] = (data || [])
        .filter((file) => file.name !== '.emptyFolderPlaceholder')
        .map((file) => {
          const { data: urlData } = supabase.storage
            .from('public-assets')
            .getPublicUrl(file.name);

          return {
            name: file.name,
            id: file.id,
            created_at: file.created_at,
            updated_at: file.updated_at,
            last_accessed_at: file.last_accessed_at,
            metadata: file.metadata as any,
            publicUrl: urlData.publicUrl,
          };
        });

      setAssets(loadedAssets);
    } catch (err: any) {
      console.error('Error fetching assets:', err);
      showNotification('Failed to load media assets', true);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    let successCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Sanitized unique file path
      const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const uniqueFileName = `${Date.now()}_${cleanName}`;

      try {
        const { error } = await supabase.storage
          .from('public-assets')
          .upload(uniqueFileName, file, {
            cacheControl: '3600',
            upsert: false,
          });

        if (error) throw error;
        successCount++;
      } catch (err: any) {
        console.error(`Upload error for ${file.name}:`, err);
        showNotification(`Failed to upload ${file.name}: ${err.message}`, true);
      }
    }

    if (successCount > 0) {
      await logAdminActivity('media.uploaded', 'storage.public-assets', undefined, {
        uploaded_count: successCount,
      });
      showNotification(`Successfully uploaded ${successCount} asset(s)!`);
      fetchMediaAssets();
    }
    setUploading(false);
  };

  const handleDeleteAsset = async (asset: MediaAsset) => {
    if (!confirm(`Are you sure you want to delete "${asset.name}"? This cannot be undone.`)) {
      return;
    }

    try {
      const { error } = await supabase.storage.from('public-assets').remove([asset.name]);
      if (error) throw error;

      await logAdminActivity('media.deleted', 'storage.public-assets', undefined, {
        asset_name: asset.name,
      });

      showNotification(`Asset "${asset.name}" deleted.`);
      setAssets((prev) => prev.filter((a) => a.name !== asset.name));
      if (previewAsset?.name === asset.name) {
        setPreviewAsset(null);
      }
    } catch (err: any) {
      console.error('Delete error:', err);
      showNotification(`Failed to delete asset: ${err.message}`, true);
    }
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2500);
  };

  const isImageFile = (name: string) => {
    return /\.(jpg|jpeg|png|webp|svg|gif)$/i.test(name);
  };

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch = asset.name.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (typeFilter === 'image') return isImageFile(asset.name);
    if (typeFilter === 'document') return !isImageFile(asset.name);
    return true;
  });

  return (
    <div className={`space-y-6 ${isPickerMode ? 'p-1' : ''}`}>
      
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg animate-in fade-in duration-150 ${
            notification.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.error ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ImageIcon className="w-6 h-6 text-brand-600" />
            <span>{isPickerMode ? 'Select Media Asset' : 'Media Library & Assets'}</span>
          </h1>
          <p className="text-xs text-slate-500">
            Securely upload, organize, and copy public URLs for hero slides, question diagrams, and study material thumbnails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            multiple
            accept="image/*,.pdf"
            onChange={(e) => handleFileUpload(e.target.files)}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-2 transition-all"
          >
            <UploadCloud className={`w-4 h-4 ${uploading ? 'animate-bounce' : ''}`} />
            <span>{uploading ? 'Uploading...' : 'Upload Asset'}</span>
          </button>

          {isPickerMode && onClose && (
            <button
              onClick={onClose}
              className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search assets by filename..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white font-medium"
            />
          </div>

          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
            {(['all', 'image', 'document'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1 rounded-lg font-bold capitalize transition-colors ${
                  typeFilter === t ? 'bg-brand-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={fetchMediaAssets}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
            title="Refresh assets"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-slate-100 text-slate-900 font-bold' : 'text-slate-400'}`}
              title="Grid View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg ${viewMode === 'list' ? 'bg-slate-100 text-slate-900 font-bold' : 'text-slate-400'}`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Assets Presentation */}
      {loading ? (
        <div className="p-16 text-center text-xs text-slate-400">Loading media library...</div>
      ) : filteredAssets.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {filteredAssets.map((asset) => {
              const isImg = isImageFile(asset.name);

              return (
                <div
                  key={asset.name}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:border-brand-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  {/* Thumbnail */}
                  <div
                    onClick={() => {
                      if (isPickerMode && onSelectAsset) {
                        onSelectAsset(asset.publicUrl);
                      } else {
                        setPreviewAsset(asset);
                      }
                    }}
                    className="aspect-square bg-slate-50 relative flex items-center justify-center cursor-pointer overflow-hidden border-b border-slate-100"
                  >
                    {isImg ? (
                      <img
                        src={asset.publicUrl}
                        alt={asset.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                      />
                    ) : (
                      <div className="text-center p-3">
                        <FileText className="w-10 h-10 text-brand-500 mx-auto" />
                        <span className="text-[10px] font-black uppercase text-slate-400 mt-1 block">PDF</span>
                      </div>
                    )}
                  </div>

                  {/* Info & Action Bar */}
                  <div className="p-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-800 truncate" title={asset.name}>
                      {asset.name}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{asset.metadata?.size ? formatBytes(asset.metadata.size) : 'File'}</span>
                      <span>{asset.created_at ? formatDate(asset.created_at) : ''}</span>
                    </div>

                    <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between">
                      {isPickerMode ? (
                        <button
                          onClick={() => onSelectAsset?.(asset.publicUrl)}
                          className="w-full py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-bold text-[10px]"
                        >
                          Use Asset
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => handleCopyUrl(asset.publicUrl)}
                            className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                            title="Copy Public URL"
                          >
                            {copiedUrl === asset.publicUrl ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <a
                            href={asset.publicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                            title="Open Link"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>

                          <button
                            onClick={() => handleDeleteAsset(asset)}
                            className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                            title="Delete Asset"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Preview</th>
                  <th className="py-3 px-4">Filename</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Uploaded</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAssets.map((asset) => {
                  const isImg = isImageFile(asset.name);

                  return (
                    <tr key={asset.name} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2 px-4">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                          {isImg ? (
                            <img src={asset.publicUrl} alt={asset.name} className="w-full h-full object-cover" />
                          ) : (
                            <File className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-4 font-bold text-slate-900 max-w-xs truncate">
                        {asset.name}
                      </td>
                      <td className="py-2 px-4 text-slate-500">
                        {asset.metadata?.size ? formatBytes(asset.metadata.size) : '—'}
                      </td>
                      <td className="py-2 px-4 text-slate-500">
                        {asset.created_at ? formatDate(asset.created_at) : '—'}
                      </td>
                      <td className="py-2 px-4 text-right space-x-2">
                        {isPickerMode ? (
                          <button
                            onClick={() => onSelectAsset?.(asset.publicUrl)}
                            className="px-3 py-1 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs"
                          >
                            Select
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => handleCopyUrl(asset.publicUrl)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                              title="Copy URL"
                            >
                              {copiedUrl === asset.publicUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => handleDeleteAsset(asset)}
                              className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="p-16 text-center bg-white rounded-3xl border border-dashed border-slate-300 space-y-3">
          <UploadCloud className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">No media assets found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Upload images, banners, or document files to use them across Hero slides, study notes, or questions.
          </p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs shadow-md"
          >
            Upload First Asset
          </button>
        </div>
      )}

      {/* Lightbox Preview Modal */}
      {previewAsset && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-black text-slate-900 truncate max-w-md">
                {previewAsset.name}
              </h3>
              <button onClick={() => setPreviewAsset(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-video bg-slate-900 rounded-2xl overflow-hidden flex items-center justify-center">
              {isImageFile(previewAsset.name) ? (
                <img src={previewAsset.publicUrl} alt={previewAsset.name} className="w-full h-full object-contain" />
              ) : (
                <FileText className="w-16 h-16 text-slate-400" />
              )}
            </div>

            <div className="p-3 bg-slate-50 rounded-xl text-xs flex items-center justify-between">
              <span className="font-mono text-slate-500 truncate max-w-xs">{previewAsset.publicUrl}</span>
              <button
                onClick={() => handleCopyUrl(previewAsset.publicUrl)}
                className="px-3 py-1.5 rounded-lg bg-brand-600 text-white font-bold text-xs"
              >
                Copy Link
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminMediaLibraryClient;
