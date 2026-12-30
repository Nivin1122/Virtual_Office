
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
} from "lucide-react";

import { useCall } from "../context/CallContext";



// WEBRTC CONFIGURATION

const ICE_SERVERS = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302",
    },
    {
      urls: "stun:stun1.l.google.com:19302",
    },
  ],
};

const VideoCallPage = () => {
  const { userId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    activeCall,
    signals,
    sendSignal,
    clearCall,
  } = useCall();

  const callId = searchParams.get("callId");
  const isInitiator = searchParams.get("initiator") === "1";

  const targetId = Number(userId);

   
  // VIDEO REFERENCES
   

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

   
  // WEBRTC REFERENCES
   

  const peerRef = useRef(null);
  const localStreamRef = useRef(null);

  const pendingCandidatesRef = useRef([]);

  // Signal queue prevents messages from being overwritten.
  const signalQueueRef = useRef([]);
  const enqueuedCountRef = useRef(0);
  const processedCountRef = useRef(0);
  const processingRef = useRef(false);

  const mountedRef = useRef(true);
  const endingRef = useRef(false);
  const initializedRef = useRef(false);

   
  // REACT STATES
   

  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);

  const [status, setStatus] = useState("Initializing camera...");
  const [error, setError] = useState("");

  const [peerReady, setPeerReady] = useState(false);

   
  // SEND SIGNAL TO OTHER USER
   

  const sendToOtherUser = async (type, extra = {}) => {
    if (!callId || !targetId) return false;

    return await sendSignal({
      type,
      target_id: targetId,
      call_id: callId,
      ...extra,
    });
  };

   
  // ADD PENDING ICE CANDIDATES
   

  const addPendingCandidates = async () => {
    const peer = peerRef.current;

    if (!peer || !peer.remoteDescription) return;

    const candidates = [...pendingCandidatesRef.current];

    pendingCandidatesRef.current = [];

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(
          new RTCIceCandidate(candidate)
        );

        console.log("Pending ICE candidate added");
      } catch (err) {
        console.error("Unable to add pending ICE candidate:", err);
      }
    }
  };

   
  // CREATE PEER CONNECTION
   

  const createPeerConnection = () => {
    if (peerRef.current) {
      return peerRef.current;
    }

    const peer = new RTCPeerConnection(ICE_SERVERS);

    // ICE candidate generation
    peer.onicecandidate = async (event) => {
      if (!event.candidate) return;

      console.log("Local ICE candidate generated");

      const sent = await sendToOtherUser("ice_candidate", {
        candidate: event.candidate.toJSON(),
      });

      if (!sent) {
        console.error("Failed to send ICE candidate");
      }
    };

    // Remote video/audio tracks
    peer.ontrack = (event) => {
      console.log("Remote track received:", event.track.kind);

      if (!remoteVideoRef.current) return;

      let remoteStream = event.streams[0];

      // Fallback when the browser does not provide a stream.
      if (!remoteStream) {
        remoteStream = new MediaStream();

        remoteStream.addTrack(event.track);
      }

      remoteVideoRef.current.srcObject = remoteStream;

      remoteVideoRef.current.play().catch((err) => {
        console.warn("Remote video autoplay:", err);
      });

      setStatus("Connected");
    };

    // Peer connection state
    peer.onconnectionstatechange = () => {
      console.log("Peer connection state:", peer.connectionState);

      if (peer.connectionState === "connected") {
        setStatus("Connected");
        setError("");
      } else if (peer.connectionState === "connecting") {
        setStatus("Connecting...");
      } else if (peer.connectionState === "disconnected") {
        setStatus("Connection interrupted");
      } else if (peer.connectionState === "failed") {
        setStatus("Connection failed");
        setError(
          "Unable to establish a direct connection. A TURN server may be required."
        );
      } else if (peer.connectionState === "closed") {
        setStatus("Call ended");
      }
    };

    peer.oniceconnectionstatechange = () => {
      console.log("ICE connection state:", peer.iceConnectionState);
    };

    peer.onsignalingstatechange = () => {
      console.log("Signaling state:", peer.signalingState);
    };

    peerRef.current = peer;

    console.log("Peer connection created");

    return peer;
  };

   
  // START CAMERA AND MICROPHONE
   

  const startMedia = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera access is unavailable. Use localhost or HTTPS."
      );
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: true,
    });

    if (!mountedRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    localStreamRef.current = stream;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;

      await localVideoRef.current.play().catch((err) => {
        console.warn("Local video playback:", err);
      });
    }

    const peer = createPeerConnection();

    // Add both camera and microphone tracks.
    stream.getTracks().forEach((track) => {
      peer.addTrack(track, stream);

      console.log("Local track added:", track.kind);
    });

    setCameraOn(true);
    setMicOn(true);

    setPeerReady(true);

    setStatus("Waiting for the other user...");
  };

   
  // CLEAN UP CALL
   

  const finishCall = async (notify = true) => {
    if (endingRef.current) return;

    endingRef.current = true;

    if (notify) {
      await sendToOtherUser("call_end");
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      localStreamRef.current = null;
    }

    if (peerRef.current) {
      peerRef.current.ontrack = null;
      peerRef.current.onicecandidate = null;

      peerRef.current.close();

      peerRef.current = null;
    }

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    clearCall();

    navigate(-1);
  };

   
  // INITIALIZE CALL
   

  useEffect(() => {
    mountedRef.current = true;

    if (!callId || !targetId) {
      setError("Invalid video call link.");
      return;
    }

    if (!activeCall || activeCall.call_id !== callId) {
      setError("This video call is no longer active.");
      return;
    }

    if (initializedRef.current) return;

    initializedRef.current = true;

    const initialize = async () => {
      try {
        console.log("Initializing video call...");

        await startMedia();
      } catch (err) {
        console.error("Camera or microphone error:", err);

        setError(
          err.name === "NotAllowedError"
            ? "Camera or microphone permission denied. Please allow access in your browser."
            : err.message || "Unable to start your camera and microphone."
        );

        setStatus("Camera unavailable");
      }
    };

    initialize();

    return () => {
      mountedRef.current = false;

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });

        localStreamRef.current = null;
      }

      if (peerRef.current) {
        peerRef.current.close();
        peerRef.current = null;
      }
    };
  }, [callId, targetId, activeCall?.call_id]);

   
  // PROCESS WEBRTC SIGNALS
   

  useEffect(() => {
    if (!peerReady || !peerRef.current || endingRef.current) {
      return;
    }

    // Add newly received signals to the queue.
    const newSignals = signals.slice(enqueuedCountRef.current);

    enqueuedCountRef.current = signals.length;

    signalQueueRef.current.push(...newSignals);

    const processQueue = async () => {
      if (processingRef.current) return;

      processingRef.current = true;

      try {
        while (
          signalQueueRef.current.length > 0 &&
          !endingRef.current
        ) {
          const currentSignal = signalQueueRef.current.shift();

          processedCountRef.current += 1;

          if (!currentSignal) continue;

          if (currentSignal.call_id !== callId) {
            continue;
          }

          const peer = peerRef.current;

          if (!peer) break;

          console.log(
            "Processing WebRTC signal:",
            currentSignal.type
          );

          // Call rejected
          if (currentSignal.type === "call_reject") {
            setStatus("Call rejected");

            await finishCall(false);
            return;
          }

          // Call ended
          if (currentSignal.type === "call_end") {
            setStatus("The other user ended the call");

            await finishCall(false);
            return;
          }

          // Backend error
          if (currentSignal.type === "call_error") {
            setError(
              currentSignal.message || "Video call signaling error."
            );
            continue;
          }

          // Caller receives acceptance.
          if (
            currentSignal.type === "call_accept" &&
            isInitiator
          ) {
            if (peer.signalingState !== "stable") {
              console.warn("Peer is not ready to create an offer");
              continue;
            }

            setStatus("Calling...");

            const offer = await peer.createOffer();

            await peer.setLocalDescription(offer);

            const sent = await sendToOtherUser("offer", {
              sdp: peer.localDescription,
            });

            if (!sent) {
              throw new Error("Unable to send WebRTC offer.");
            }

            console.log("WebRTC offer sent");
          }

          // Receiver receives offer.
          else if (
            currentSignal.type === "offer" &&
            !isInitiator
          ) {
            if (peer.signalingState !== "stable") {
              console.warn("Peer is not ready to receive offer");
              continue;
            }

            await peer.setRemoteDescription(
              new RTCSessionDescription(currentSignal.sdp)
            );

            await addPendingCandidates();

            const answer = await peer.createAnswer();

            await peer.setLocalDescription(answer);

            const sent = await sendToOtherUser("answer", {
              sdp: peer.localDescription,
            });

            if (!sent) {
              throw new Error("Unable to send WebRTC answer.");
            }

            console.log("WebRTC answer sent");

            setStatus("Connecting...");
          }

          // Caller receives answer.
          else if (
            currentSignal.type === "answer" &&
            isInitiator
          ) {
            await peer.setRemoteDescription(
              new RTCSessionDescription(currentSignal.sdp)
            );

            await addPendingCandidates();

            console.log("Remote answer received");

            setStatus("Connecting...");
          }

          // ICE candidate received.
          else if (currentSignal.type === "ice_candidate") {
            if (!currentSignal.candidate) continue;

            if (!peer.remoteDescription) {
              pendingCandidatesRef.current.push(
                currentSignal.candidate
              );

              console.log("ICE candidate queued");
            } else {
              await peer.addIceCandidate(
                new RTCIceCandidate(currentSignal.candidate)
              );

              console.log("Remote ICE candidate added");
            }
          }
        }
      } catch (err) {
        console.error("WebRTC signaling error:", err);

        setError(
          err.message || "Unable to establish the video connection."
        );
      } finally {
        processingRef.current = false;

        // Process anything added while the queue was running.
        if (signalQueueRef.current.length > 0) {
          processQueue();
        }
      }
    };

    processQueue();
  }, [signals, peerReady]);

   
  // TOGGLE CAMERA
   

  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;

    setCameraOn(track.enabled);
  };

   
  // TOGGLE MICROPHONE
   

  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];

    if (!track) return;

    track.enabled = !track.enabled;

    setMicOn(track.enabled);
  };

   
  // USER INTERFACE
   

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white">

      <div className="mx-auto max-w-7xl">

        {/* Header */}

        <div className="mb-5 flex items-center justify-between">

          <div>
            <h1 className="text-2xl font-bold">
              Video Call
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              {activeCall?.username || `User ${userId}`}
            </p>
          </div>

          <span className="rounded-full bg-slate-800 px-4 py-2 text-sm">
            {status}
          </span>

        </div>

        {/* Error */}

        {error && (
          <div className="mb-4 rounded-lg bg-red-500/20 p-4 text-red-300">
            {error}
          </div>
        )}

        {/* Video Windows */}

        <div className="grid min-h-[65vh] grid-cols-1 gap-4 md:grid-cols-2">

          {/* Remote video */}

          <div className="relative min-h-[350px] overflow-hidden rounded-2xl bg-slate-800">

            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="h-full min-h-[350px] w-full object-cover"
            />

            <span className="absolute bottom-4 left-4 rounded-lg bg-black/60 px-3 py-2 text-sm">
              {activeCall?.username || "Other user"}
            </span>

          </div>

          {/* Local video */}

          <div className="relative min-h-[350px] overflow-hidden rounded-2xl bg-slate-800">

            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="h-full min-h-[350px] w-full scale-x-[-1] object-cover"
            />

            <span className="absolute bottom-4 left-4 rounded-lg bg-black/60 px-3 py-2 text-sm">
              You
            </span>

          </div>

        </div>

        {/* Controls */}

        <div className="mt-8 flex items-center justify-center gap-5">

          <button
            onClick={toggleMic}
            disabled={!localStreamRef.current}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-700 transition hover:bg-slate-600 disabled:opacity-50"
            title="Toggle microphone"
          >
            {micOn ? (
              <Mic size={22} />
            ) : (
              <MicOff size={22} />
            )}
          </button>

          <button
            onClick={toggleCamera}
            disabled={!localStreamRef.current}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-700 transition hover:bg-slate-600 disabled:opacity-50"
            title="Toggle camera"
          >
            {cameraOn ? (
              <Video size={22} />
            ) : (
              <VideoOff size={22} />
            )}
          </button>

          <button
            onClick={() => finishCall(true)}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 transition hover:bg-red-700"
            title="End call"
          >
            <PhoneOff size={23} />
          </button>

        </div>

      </div>
    </div>
  );
};

export default VideoCallPage;