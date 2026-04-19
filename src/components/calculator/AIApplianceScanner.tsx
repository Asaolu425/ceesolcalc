import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, X, Loader2, CheckCircle2, AlertCircle, Info, Plus, Pencil, Sparkles, Shield, Eye, Zap, ZoomIn, ZoomOut } from "lucide-react";
import { Appliance, generateId } from "@/lib/solar-calculations";
import { useToast } from "@/hooks/use-toast";

interface DetectedAppliance {
  name: string;
  brand: string;
  model: string;
  detectedWatts: number;
  ocrWatts: number;
  finalWatts: number;
  finalSource: "ocr" | "brand_lookup" | "ai_estimate";
  finalConfidence: "high" | "medium" | "low";
  quantity: number;
  estimatedHoursPerDay: number;
  notes: string;
  // UI state
  selected: boolean;
  editedWatts?: number;
  editedHours?: number;
  editedQuantity?: number;
}

interface ScanResult {
  appliances: DetectedAppliance[];
  roomType: string;
  overallNotes: string;
}

interface Props {
  onAddAppliances: (appliances: Appliance[]) => void;
  onClose: () => void;
}

const confidenceConfig = {
  high: { color: "text-green-500", bg: "bg-green-500/10 border-green-500/30", icon: CheckCircle2, label: "High" },
  medium: { color: "text-yellow-500", bg: "bg-yellow-500/10 border-yellow-500/30", icon: AlertCircle, label: "Medium" },
  low: { color: "text-orange-500", bg: "bg-orange-500/10 border-orange-500/30", icon: Info, label: "Low" },
};

const sourceLabels: Record<string, string> = {
  ocr: "📋 Label OCR",
  brand_lookup: "🏷️ Brand Match",
  ai_estimate: "🤖 AI Estimate",
};

const AIApplianceScanner = ({ onAddAppliances, onClose }: Props) => {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const { toast } = useToast();
  const [zoomLevel, setZoomLevel] = useState(1);

  const processImage = useCallback(async (base64: string, mimeType: string) => {
    setScanning(true);
    try {
      // Use fetch directly to handle large payloads properly
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      
      const resp = await fetch(`${supabaseUrl}/functions/v1/scan-appliances`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${anonKey}`,
        },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "Scan failed" }));
        throw new Error(errData.error || `Error ${resp.status}`);
      }

      const data = await resp.json();
      if (data?.error) throw new Error(data.error);

      const appliances = (data.appliances || []).map((a: any) => ({
        ...a,
        selected: true,
      }));

      setResult({
        appliances,
        roomType: data.roomType || "unknown",
        overallNotes: data.overallNotes || "",
      });

      if (appliances.length === 0) {
        toast({ title: "No appliances detected", description: "Try a clearer photo or different angle.", variant: "destructive" });
      } else {
        toast({ title: `${appliances.length} appliance(s) detected!`, description: `Room type: ${data.roomType || "unknown"}` });
      }
    } catch (err: any) {
      console.error("Scan error:", err);
      toast({ title: "Scan failed", description: err.message || "Please try again", variant: "destructive" });
    } finally {
      setScanning(false);
    }
  }, [toast]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please use an image under 10MB", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setPreviewUrl(dataUrl);
      const base64 = dataUrl.split(",")[1];
      processImage(base64, file.type);
    };
    reader.readAsDataURL(file);
  }, [processImage, toast]);

  const startCamera = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast({ title: "Camera not supported", description: "Your browser doesn't support camera access. Please upload an image instead.", variant: "destructive" });
        return;
      }
      // Call getUserMedia directly in gesture handler to preserve context
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setZoomLevel(1);
      // Attach stream after state update via setTimeout to ensure video element is rendered
      setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch (err: any) {
      console.error("Camera error:", err);
      if (err.name === "NotAllowedError") {
        toast({ title: "Camera access denied", description: "Please allow camera access in your browser settings, or upload an image instead.", variant: "destructive" });
      } else if (err.name === "NotFoundError") {
        toast({ title: "No camera found", description: "Please upload an image instead.", variant: "destructive" });
      } else {
        toast({ title: "Camera error", description: "Could not access camera. Please upload an image instead.", variant: "destructive" });
      }
    }
  }, [toast]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
    setZoomLevel(1);
  }, []);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return;

    // Step 1: Mirror CSS `object-cover` — the container crops the video to its aspect ratio
    // before the zoom transform is applied. We must do the same so the capture matches what
    // the user actually sees in the viewfinder.
    const containerRect = video.getBoundingClientRect();
    const containerAspect = containerRect.width / containerRect.height;
    const videoAspect = vw / vh;

    let baseW = vw;
    let baseH = vh;
    if (videoAspect > containerAspect) {
      // Video is wider than container — sides are cropped by object-cover
      baseW = vh * containerAspect;
    } else {
      // Video is taller than container — top/bottom are cropped by object-cover
      baseH = vw / containerAspect;
    }
    const baseX = (vw - baseW) / 2;
    const baseY = (vh - baseH) / 2;

    // Step 2: Apply the centered zoom crop on top of the object-cover region
    const zoom = Math.max(1, zoomLevel);
    const cropW = baseW / zoom;
    const cropH = baseH / zoom;
    const cropX = baseX + (baseW - cropW) / 2;
    const cropY = baseY + (baseH - cropH) / 2;

    canvas.width = Math.round(cropW);
    canvas.height = Math.round(cropH);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setPreviewUrl(dataUrl);
    stopCamera();
    const base64 = dataUrl.split(",")[1];
    processImage(base64, "image/jpeg");
  }, [processImage, stopCamera, zoomLevel]);

  const toggleSelect = (idx: number) => {
    if (!result) return;
    const updated = [...result.appliances];
    updated[idx] = { ...updated[idx], selected: !updated[idx].selected };
    setResult({ ...result, appliances: updated });
  };

  const updateAppliance = (idx: number, field: string, value: number) => {
    if (!result) return;
    const updated = [...result.appliances];
    updated[idx] = { ...updated[idx], [field]: value };
    setResult({ ...result, appliances: updated });
  };

  const addSelected = () => {
    if (!result) return;
    const selected = result.appliances.filter((a) => a.selected);
    const newAppliances: Appliance[] = selected.map((a) => ({
      id: generateId(),
      name: a.name,
      quantity: a.editedQuantity ?? a.quantity,
      watts: a.editedWatts ?? a.finalWatts,
      hoursPerDay: a.editedHours ?? a.estimatedHoursPerDay,
    }));
    onAddAppliances(newAppliances);
    toast({ title: `${newAppliances.length} appliance(s) added to your load list!` });
    onClose();
  };

  const resetScan = () => {
    setResult(null);
    setPreviewUrl(null);
    stopCamera();
  };

  const selectedCount = result?.appliances.filter((a) => a.selected).length || 0;

  return (
    <div className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-md flex flex-col" style={{ touchAction: "pan-y" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card/80">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h2 className="font-display text-lg font-bold text-foreground">AI Energy Scanner</h2>
        </div>
        <button onClick={() => { stopCamera(); onClose(); }} className="p-2 rounded-lg hover:bg-secondary transition-colors">
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* No result yet — show capture UI */}
        {!result && !scanning && (
          <div className="flex flex-col items-center p-4 sm:p-6 gap-4 sm:gap-6">
            {cameraActive ? (
              <div className="w-full max-w-lg flex flex-col gap-3">
                {/* Fixed-height camera container with overflow hidden for zoom */}
                <div className="relative w-full rounded-xl border border-border overflow-hidden bg-black" style={{ height: "min(55vh, 360px)", touchAction: "none" }}>
                  <video
                    ref={videoRef}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-150"
                    style={{ transform: `scale(${zoomLevel})` }}
                    playsInline
                    muted
                  />
                </div>
                <canvas ref={canvasRef} className="hidden" />

                {/* Zoom slider */}
                <div className="flex items-center gap-3 px-2">
                  <ZoomOut className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <input
                    type="range"
                    min="1"
                    max="4"
                    step="0.1"
                    value={zoomLevel}
                    onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
                    className="flex-1 h-1.5 accent-primary cursor-pointer"
                  />
                  <ZoomIn className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-xs text-muted-foreground w-10 text-right font-mono">{zoomLevel.toFixed(1)}×</span>
                </div>

                {/* Action buttons */}
                <div className="flex justify-center gap-4">
                  <button onClick={capturePhoto} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors shadow-lg">
                    <Camera className="w-5 h-5" /> Capture
                  </button>
                  <button onClick={stopCamera} className="flex items-center gap-2 px-4 py-3 rounded-xl border border-border text-muted-foreground hover:bg-secondary transition-colors">
                    <X className="w-4 h-4" /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                {previewUrl && (
                  <img src={previewUrl} alt="Preview" className="w-full max-w-md rounded-xl border border-border" />
                )}
                {!previewUrl && (
                  <>
                    <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <Camera className="w-12 h-12 text-primary" />
                    </div>
                    <div className="text-center max-w-md">
                      <h3 className="text-xl font-bold text-foreground mb-2">Scan Your Appliances</h3>
                      <p className="text-sm text-muted-foreground mb-1">
                        Take a photo or upload an image of your room/appliances. Our AI will detect them, read power labels, and estimate wattage.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 mt-3">
                        {["🤖 AI Detection", "📋 Label OCR", "🏷️ Brand Lookup", "✏️ User Edit"].map((s) => (
                          <span key={s} className="text-xs bg-secondary border border-border rounded-full px-3 py-1 text-muted-foreground">{s}</span>
                        ))}
                      </div>
                    </div>
                  </>
                )}
                <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
                  <button onClick={startCamera} className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors">
                    <Camera className="w-5 h-5" /> Use Camera
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border-2 border-primary/30 text-primary font-semibold hover:bg-primary/5 transition-colors">
                    <Upload className="w-5 h-5" /> Upload Image
                  </button>
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileUpload} className="hidden" />
              </>
            )}
          </div>
        )}

        {/* Scanning animation */}
        {scanning && (
          <div className="flex flex-col items-center justify-center p-4 sm:p-6 gap-4 sm:gap-6">
            {previewUrl && (
              <div className="relative w-full max-w-md">
                <img src={previewUrl} alt="Scanning" className="w-full rounded-xl border border-border opacity-70" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-card/90 backdrop-blur-sm rounded-xl p-6 text-center border border-primary/30">
                    <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto mb-3" />
                    <p className="font-semibold text-foreground">Analyzing image...</p>
                    <p className="text-xs text-muted-foreground mt-1">Detecting appliances • Reading labels • Matching brands</p>
                  </div>
                </div>
                {/* Scanning line animation */}
                <motion.div
                  className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent"
                  animate={{ top: ["0%", "100%", "0%"] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                />
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {result && !scanning && (
          <div className="p-4 space-y-4 max-w-2xl mx-auto">
            {/* Image preview + room info */}
            <div className="flex flex-col sm:flex-row gap-4">
              {previewUrl && (
                <img src={previewUrl} alt="Scanned" className="w-full sm:w-40 h-28 sm:h-auto object-cover rounded-xl border border-border" />
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Eye className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-foreground">Room: {result.roomType}</span>
                </div>
                {result.overallNotes && (
                  <p className="text-xs text-muted-foreground">{result.overallNotes}</p>
                )}
                <div className="flex gap-2 mt-2 text-xs">
                  <span className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 font-medium">{result.appliances.length} detected</span>
                  <span className="bg-green-500/10 text-green-600 rounded-full px-2.5 py-0.5 font-medium">
                    {result.appliances.filter((a) => a.finalConfidence === "high").length} high confidence
                  </span>
                </div>
              </div>
            </div>

            {/* Detection pipeline legend */}
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="flex items-center gap-1 bg-green-500/10 border border-green-500/20 rounded-lg px-2.5 py-1">
                <Shield className="w-3 h-3 text-green-500" /> High = Label/OCR
              </span>
              <span className="flex items-center gap-1 bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-2.5 py-1">
                <AlertCircle className="w-3 h-3 text-yellow-500" /> Medium = Brand Match
              </span>
              <span className="flex items-center gap-1 bg-orange-500/10 border border-orange-500/20 rounded-lg px-2.5 py-1">
                <Info className="w-3 h-3 text-orange-500" /> Low = AI Estimate
              </span>
            </div>

            {/* Appliance list */}
            <div className="space-y-3">
              {result.appliances.map((a, idx) => {
                const conf = confidenceConfig[a.finalConfidence];
                const ConfIcon = conf.icon;
                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`border rounded-xl p-3.5 transition-all ${
                      a.selected ? "border-primary/40 bg-primary/5" : "border-border bg-card opacity-60"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Checkbox */}
                      <button
                        onClick={() => toggleSelect(idx)}
                        className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                          a.selected ? "bg-primary border-primary" : "border-muted-foreground/40"
                        }`}
                      >
                        {a.selected && <CheckCircle2 className="w-3.5 h-3.5 text-primary-foreground" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        {/* Name + badges */}
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="font-semibold text-foreground text-sm">{a.name}</span>
                          <span className={`text-[10px] font-medium rounded-full px-2 py-0.5 border ${conf.bg} ${conf.color}`}>
                            <ConfIcon className="w-3 h-3 inline mr-0.5" />
                            {conf.label}
                          </span>
                          <span className="text-[10px] bg-secondary border border-border rounded-full px-2 py-0.5 text-muted-foreground">
                            {sourceLabels[a.finalSource]}
                          </span>
                        </div>

                        {/* Brand/model info */}
                        {(a.brand || a.model) && (
                          <p className="text-xs text-muted-foreground mb-1.5">
                            {a.brand && <span className="font-medium">{a.brand}</span>}
                            {a.model && <span className="ml-1 opacity-75">({a.model})</span>}
                          </p>
                        )}

                        {/* Notes */}
                        {a.notes && (
                          <p className="text-xs text-muted-foreground/80 italic mb-2">{a.notes}</p>
                        )}

                        {/* Editable fields */}
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                              <Zap className="w-2.5 h-2.5" /> Watts
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={50000}
                              value={a.editedWatts ?? a.finalWatts}
                              onChange={(e) => updateAppliance(idx, "editedWatts", Math.max(1, Number(e.target.value)))}
                              className="w-full px-2 py-1 rounded-md border border-border bg-background text-foreground text-sm mt-0.5"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Qty</label>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={a.editedQuantity ?? a.quantity}
                              onChange={(e) => updateAppliance(idx, "editedQuantity", Math.max(1, Number(e.target.value)))}
                              className="w-full px-2 py-1 rounded-md border border-border bg-background text-foreground text-sm mt-0.5"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Hrs/Day</label>
                            <input
                              type="number"
                              min={0.5}
                              max={24}
                              step={0.5}
                              value={a.editedHours ?? a.estimatedHoursPerDay}
                              onChange={(e) => updateAppliance(idx, "editedHours", Math.max(0.5, Number(e.target.value)))}
                              className="w-full px-2 py-1 rounded-md border border-border bg-background text-foreground text-sm mt-0.5"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {result.appliances.length === 0 && (
              <div className="text-center py-10 text-muted-foreground">
                <Camera className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No appliances detected. Try a different angle or clearer photo.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom action bar */}
      {result && !scanning && result.appliances.length > 0 && (
        <div className="border-t border-border bg-card/90 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3">
          <button onClick={resetScan} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:bg-secondary transition-colors">
            <Camera className="w-4 h-4" /> Rescan
          </button>
          <button
            onClick={addSelected}
            disabled={selectedCount === 0}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40"
          >
            <Plus className="w-4 h-4" /> Add {selectedCount} to Load List
          </button>
        </div>
      )}
    </div>
  );
};

export default AIApplianceScanner;
