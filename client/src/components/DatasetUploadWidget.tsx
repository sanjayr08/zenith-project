import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, Loader } from 'lucide-react';
import api from '../services/api';
import { toast } from 'sonner';

interface DatasetUploadWidgetProps {
    onUploadSuccess?: () => void;
    title?: string;
    datasetType?: 'INVENTORY' | 'SALES';
    iconColor?: string;
}

const DatasetUploadWidget: React.FC<DatasetUploadWidgetProps> = ({
    onUploadSuccess,
    title = "Upload Dataset",
    datasetType = 'INVENTORY',
    iconColor = "indigo"
}) => {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [dragActive, setDragActive] = useState(false);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    };

    const handleFileSelect = (selectedFile: File) => {
        const allowedTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/json'];
        const allowedExtensions = ['.csv', '.xlsx', '.xls', '.json'];

        const fileExtension = selectedFile.name.toLowerCase().substring(selectedFile.name.lastIndexOf('.'));

        if (!allowedTypes.includes(selectedFile.type) && !allowedExtensions.includes(fileExtension)) {
            toast.error('Invalid file type. Please upload CSV, Excel, or JSON files only.');
            return;
        }

        if (selectedFile.size > 10 * 1024 * 1024) {
            toast.error('File size exceeds 10MB limit.');
            return;
        }

        setFile(selectedFile);
    };

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            handleFileSelect(e.target.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            toast.error('Please select a file first.');
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append('dataset', file);
        formData.append('datasetType', datasetType);

        try {
            const response = await api.post('/dataset-analysis/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            toast.success(`${title} uploaded and analyzed successfully!`);
            setFile(null);
            if (onUploadSuccess) {
                onUploadSuccess();
            }
        } catch (error: any) {
            console.error('Upload error:', error);
            toast.error(error.response?.data?.message || 'Failed to upload dataset');
        } finally {
            setUploading(false);
        }
    };

    const borderColor = dragActive
        ? `border-${iconColor}-500 bg-${iconColor}-500/10`
        : `border-slate-700 bg-slate-800/30 hover:border-${iconColor}-400 hover:bg-slate-800/50`;

    // Map icon colors to specific gradient classes for the button
    const getButtonClass = () => {
        if (iconColor === 'orange') return 'bg-gradient-to-r from-orange-500 to-amber-600 shadow-orange-500/20 hover:shadow-orange-500/40 text-white border border-white/10';
        if (iconColor === 'emerald') return 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/20 hover:shadow-emerald-500/40 text-white border border-white/10';
        // Default (indogo/primary)
        return 'bg-gradient-to-r from-indigo-600 to-violet-600 shadow-indigo-500/20 hover:shadow-indigo-500/40 text-white border border-white/10';
    };

    return (
        <div className={`glass-card p-6 bg-gradient-to-br from-${iconColor}-900/20 to-slate-900/50 border-white/5`}>
            <div className="flex items-center gap-3 mb-4">
                <div className={`p-2.5 rounded-xl bg-${iconColor}-500/10 text-${iconColor}-400 border border-${iconColor}-500/20`}>
                    <Upload className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-100 tracking-tight">{title}</h3>
            </div>
            <p className="text-sm text-slate-400 font-medium mb-6">
                Upload CSV, Excel, or JSON files for AI-powered analysis
            </p>

            <div
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${borderColor}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                {!file ? (
                    <>
                        <div className="w-16 h-16 rounded-full bg-slate-800/50 mx-auto mb-4 flex items-center justify-center border border-white/5">
                            <FileText className="w-8 h-8 text-slate-500" />
                        </div>
                        <p className="text-sm font-bold text-slate-300 mb-1">
                            Drag and drop your file here
                        </p>
                        <p className="text-xs text-slate-500 font-medium mb-4 uppercase tracking-wider">or</p>
                        <label className={`inline-block btn-premium ${getButtonClass()} text-sm cursor-pointer`}>
                            Browse Files
                            <input
                                type="file"
                                className="hidden"
                                accept=".csv,.xlsx,.xls,.json"
                                onChange={handleFileInputChange}
                            />
                        </label>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-4">
                            Supported: CSV, Excel, JSON (Max 10MB)
                        </p>
                    </>
                ) : (
                    <div className="flex items-center justify-between bg-slate-800/80 backdrop-blur-sm rounded-xl p-4 border border-white/10 shadow-sm">
                        <div className="flex items-center gap-3">
                            <CheckCircle className="w-5 h-5 text-emerald-400" />
                            <div className="text-left">
                                <p className="text-sm font-bold text-slate-200">{file.name}</p>
                                <p className="text-xs text-slate-500 font-medium">
                                    {(file.size / 1024).toFixed(2)} KB
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setFile(null)}
                            className="text-xs text-rose-500 hover:text-rose-600 font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                            Remove
                        </button>
                    </div>
                )}
            </div>

            {file && (
                <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className={`w-full mt-6 btn-premium ${getButtonClass()} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                    {uploading ? (
                        <>
                            <Loader className="w-4 h-4 animate-spin" />
                            Analyzing Dataset...
                        </>
                    ) : (
                        <>
                            <Upload className="w-4 h-4" />
                            Upload & Analyze
                        </>
                    )}
                </button>
            )}
        </div>
    );
};

export default DatasetUploadWidget;
