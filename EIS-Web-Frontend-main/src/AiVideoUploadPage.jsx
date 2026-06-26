import React, { useState } from 'react';
import { Upload, Video, Server, CheckCircle2, AlertCircle, RefreshCw, Camera, User } from 'lucide-react';

export default function AiVideoUploadPage({ t, rtl }) {
  const [activeTab, setActiveTab] = useState('accident'); // 'accident' | 'face'

  // Accident Tab State
  const [videoFile, setVideoFile] = useState(null);
  const [plateNumber, setPlateNumber] = useState("");
  const [cameraId, setCameraId] = useState("CAM-UPLOAD");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  // Face ID Tab State
  const [faceImage, setFaceImage] = useState(null);
  const [facePlate, setFacePlate] = useState("");
  const [faceCameraId, setFaceCameraId] = useState("CAR-CAM-001");
  const [faceLoading, setFaceLoading] = useState(false);
  const [faceResult, setFaceResult] = useState(null);
  const [faceError, setFaceError] = useState("");

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) setVideoFile(e.target.files[0]);
  };

  const handleFaceFileChange = (e) => {
    if (e.target.files && e.target.files[0]) setFaceImage(e.target.files[0]);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!videoFile) {
      setError(t.chooseVideoFirst || "Please select a video");
      return;
    }
    
    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("video", videoFile);
    if (plateNumber) formData.append("plateNumber", plateNumber);
    if (cameraId) formData.append("cameraId", cameraId);

    try {
      const aiApiUrl = import.meta.env.VITE_AI_API_URL || "http://127.0.0.1:8000";
      const response = await fetch(`${aiApiUrl}/analyze-video`, {
        method: "POST",
        body: formData,
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || t.analyzeFailed || "Failed");
      }
      
      setResult(data);
    } catch (err) {
      setError(err.message || t.unexpectedError || "Error");
    } finally {
      setLoading(false);
    }
  };

  const handleFaceIdentify = async (e) => {
    e.preventDefault();
    if (!faceImage) {
      setFaceError(t.selectFaceImage || "Please choose an image first");
      return;
    }
    
    setFaceLoading(true);
    setFaceError("");
    setFaceResult(null);

    const formData = new FormData();
    formData.append("faceImage", faceImage);
    if (facePlate) formData.append("vehiclePlate", facePlate);
    if (faceCameraId) formData.append("cameraId", faceCameraId);

    try {
      const baseUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:4000/api";
      const backendUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
      const response = await fetch(`${backendUrl}/simulation/driver-identification`, {
        method: "POST",
        body: formData,
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || "Face identification failed");
      }
      
      setFaceResult(data);
    } catch (err) {
      setFaceError(err.message || t.unexpectedError || "Error");
    } finally {
      setFaceLoading(false);
    }
  };

  const isDark = document.documentElement.classList.contains("dark");

  return (
    <div className={`space-y-6 ${rtl ? 'text-right' : ''}`}>
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">{t.aiUpload || "AI Upload"}</h1>
      </div>

      {/* Tabs Header */}
      <div className="flex border-b border-gray-200 dark:border-[#2d3139]">
        <button
          className={`py-3 px-6 text-sm font-medium border-b-2 transition-colors ${activeTab === 'accident' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
          onClick={() => setActiveTab('accident')}
        >
          <Video className="w-4 h-4 inline-block mr-2" style={{ marginInlineEnd: '0.5rem', marginInlineStart: '0' }}/>
          {t.accidentTab || "Upload Accident Video"}
        </button>
        <button
          className={`py-3 px-6 text-sm font-medium border-b-2 transition-colors ${activeTab === 'face' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
          onClick={() => setActiveTab('face')}
        >
          <Camera className="w-4 h-4 inline-block mr-2" style={{ marginInlineEnd: '0.5rem', marginInlineStart: '0' }}/>
          {t.faceIdTab || "Simulate Face ID"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        
        {/* ===================== TAB: ACCIDENT VIDEO ===================== */}
        {activeTab === 'accident' && (
          <>
            {/* Upload Form */}
            <div className="bg-white dark:bg-[#1a1c23] border border-gray-100 dark:border-[#2d3139] rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100 dark:border-[#2d3139]">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Upload className="w-5 h-5 text-blue-500" />
                  {t.aiUploadTitle || "Upload Accident Video"}
                </h2>
              </div>
              <div className="p-6">
                <form onSubmit={handleAnalyze} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.selectVideo || "Select video"}</label>
                    <input 
                      type="file" accept="video/*" onChange={handleFileChange} required
                      className="w-full bg-gray-50 dark:bg-[#121318] border border-gray-200 dark:border-[#2d3139] rounded-lg px-4 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.plateNumberOptional || "Plate Number (Optional)"}</label>
                    <input 
                      type="text" value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} placeholder="e.g. 12-34567"
                      className="w-full bg-gray-50 dark:bg-[#121318] border border-gray-200 dark:border-[#2d3139] rounded-lg px-4 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.cameraId || "Camera ID"}</label>
                    <input 
                      type="text" value={cameraId} onChange={(e) => setCameraId(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-[#121318] border border-gray-200 dark:border-[#2d3139] rounded-lg px-4 py-2"
                    />
                  </div>

                  {error && (
                    <div className="p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 rounded-lg text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}

                  <button type="submit" disabled={loading || !videoFile} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50">
                    {loading ? <><RefreshCw className="w-5 h-5 animate-spin" /> {t.processing || "Processing..."}</> : <><Server className="w-5 h-5" /> {t.upload || "Upload & Analyze"}</>}
                  </button>
                </form>
              </div>
            </div>

            {/* Results Card */}
            {result && (
              <div className="bg-white dark:bg-[#1a1c23] border border-gray-100 dark:border-[#2d3139] rounded-xl shadow-sm overflow-hidden flex flex-col">
                <div className={`p-4 border-b border-gray-100 dark:border-[#2d3139] ${result.accidentDetected ? 'bg-red-50 dark:bg-red-900/10' : 'bg-green-50 dark:bg-green-900/10'}`}>
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    {result.accidentDetected ? <AlertCircle className="w-5 h-5 text-red-500" /> : <CheckCircle2 className="w-5 h-5 text-green-500" />}
                    {t.analysisResult || "Analysis Result"}
                  </h2>
                </div>
                
                <div className="p-6 flex-1 flex flex-col space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 dark:bg-[#121318] p-4 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">{t.accidentDetected || "Accident Detected"}</p>
                      <p className={`text-lg font-bold ${result.accidentDetected ? 'text-red-500' : 'text-green-500'}`}>
                        {formatBoolean(result.accidentDetected, t)}
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#121318] p-4 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">{t.confidence || "Confidence"}</p>
                      <p className="text-lg font-bold">{(result.confidence * 100).toFixed(1)}%</p>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-gray-50 dark:bg-[#121318] rounded-lg">
                    <p className="text-sm font-medium mb-1">{t.serverMessage || "Server Message"}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {result.accidentDetected && result.dispatchSent ? (t.analysisSentToDispatch || "Sent to dispatch") : result.message}
                    </p>
                  </div>
                  {result.videoUrl && (
                    <div className="mt-4 flex-1">
                      <video src={result.videoUrl} controls className="w-full rounded-lg border border-gray-200 dark:border-[#2d3139]" style={{ maxHeight: '250px' }} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* ===================== TAB: FACE IDENTIFICATION ===================== */}
        {activeTab === 'face' && (
          <>
            {/* Face Form */}
            <div className="bg-white dark:bg-[#1a1c23] border border-gray-100 dark:border-[#2d3139] rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100 dark:border-[#2d3139]">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-500" />
                  {t.uploadFaceImage || "Upload Driver Face"}
                </h2>
              </div>
              <div className="p-6">
                <form onSubmit={handleFaceIdentify} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.selectFaceImage || "Select face image"}</label>
                    <input 
                      type="file" accept="image/*" onChange={handleFaceFileChange} required
                      className="w-full bg-gray-50 dark:bg-[#121318] border border-gray-200 dark:border-[#2d3139] rounded-lg px-4 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.plateNumberOptional || "Plate Number (Optional)"}</label>
                    <input 
                      type="text" value={facePlate} onChange={(e) => setFacePlate(e.target.value)} placeholder="e.g. 12-34567"
                      className="w-full bg-gray-50 dark:bg-[#121318] border border-gray-200 dark:border-[#2d3139] rounded-lg px-4 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.cameraId || "Camera ID"}</label>
                    <input 
                      type="text" value={faceCameraId} onChange={(e) => setFaceCameraId(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-[#121318] border border-gray-200 dark:border-[#2d3139] rounded-lg px-4 py-2"
                    />
                  </div>

                  {faceError && (
                    <div className="p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 rounded-lg text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      {faceError}
                    </div>
                  )}

                  <button type="submit" disabled={faceLoading || !faceImage} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50">
                    {faceLoading ? <><RefreshCw className="w-5 h-5 animate-spin" /> {t.processing || "Processing..."}</> : <><User className="w-5 h-5" /> {t.identifyDriver || "Identify Driver"}</>}
                  </button>
                </form>
              </div>
            </div>

            {/* Face Result Card */}
            {faceResult && (
              <div className="bg-white dark:bg-[#1a1c23] border border-gray-100 dark:border-[#2d3139] rounded-xl shadow-sm overflow-hidden flex flex-col">
                <div className={`p-4 border-b border-gray-100 dark:border-[#2d3139] ${faceResult.matched ? 'bg-green-50 dark:bg-green-900/10' : 'bg-red-50 dark:bg-red-900/10'}`}>
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    {faceResult.matched ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <AlertCircle className="w-5 h-5 text-red-500" />}
                    {t.identificationResult || "Identification Result"}
                  </h2>
                </div>
                
                <div className="p-6 flex-1 flex flex-col space-y-4">
                  {faceResult.matched ? (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 dark:bg-[#121318] p-4 rounded-lg">
                          <p className="text-xs text-gray-500 mb-1">{t.driverName || "Driver Name"}</p>
                          <p className="text-lg font-bold text-green-600">{faceResult.driver?.fullName || t.notAvailable}</p>
                        </div>
                        <div className="bg-gray-50 dark:bg-[#121318] p-4 rounded-lg">
                          <p className="text-xs text-gray-500 mb-1">{t.matchConfidence || "Match Confidence"}</p>
                          <p className="text-lg font-bold">{(faceResult.confidence * 100).toFixed(1)}%</p>
                        </div>
                        <div className="bg-gray-50 dark:bg-[#121318] p-4 rounded-lg">
                          <p className="text-xs text-gray-500 mb-1">{t.driverPhone || "Phone"}</p>
                          <p className="text-lg font-bold">{faceResult.driver?.phone || t.notAvailable}</p>
                        </div>
                        <div className="bg-gray-50 dark:bg-[#121318] p-4 rounded-lg">
                          <p className="text-xs text-gray-500 mb-1">{t.driverSession || "Session"}</p>
                          <p className="text-lg font-bold">{faceResult.session?.status || t.notAvailable}</p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="bg-gray-50 dark:bg-[#121318] p-4 rounded-lg text-center">
                      <p className="text-lg font-bold text-red-500 mb-2">{t.driverNotFound || "Unknown Driver"}</p>
                      <p className="text-sm text-gray-500">{faceResult.message || "No registered driver matched"}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}

function formatBoolean(value, t) {
  return value ? (t.yes || "Yes") : (t.no || "No");
}
