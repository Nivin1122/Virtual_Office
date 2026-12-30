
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
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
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

    peer.ontrack = (event) => {
      console.log("Remote track received:", event.track.kind);

      if (!remoteVideoRef.current) return;

      let remoteStream = event.streams[0];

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

          if (currentSignal.type === "call_reject") {
            setStatus("Call rejected");
            await finishCall(false);
            return;
          }

          if (currentSignal.type === "call_end") {
            setStatus("The other user ended the call");
            await finishCall(false);
            return;
          }

          if (currentSignal.type === "call_error") {
            setError(
              currentSignal.message || "Video call signaling error."
            );
            continue;
          }

          // CALLER RECEIVES ACCEPTANCE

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

          // RECEIVER RECEIVES OFFER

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

          // CALLER RECEIVES ANSWER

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

          // ICE CANDIDATE RECEIVED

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
    <div className="min-h-screen bg-[#F4F7F4] p-4 text-[#263B35] md:p-7">

      <div className="mx-auto max-w-[1500px]">

        {/* HEADER */}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-2xl font-bold text-[#263B35]">
              Start Meeting Now !!!
            </h1>

            <p className="mt-1 text-sm text-[#718078]">
              {activeCall?.username || `User ${userId}`}
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[#DCE5DF] bg-white px-4 py-2.5 shadow-sm">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                status === "Connected"
                  ? "bg-green-500"
                  : "bg-amber-500"
              }`}
            />
            <span className="text-sm font-semibold text-[#344E41]">
              {status}
            </span>
          </div>

        </div>

        {/* MAIN LAYOUT */}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">

          {/* LEFT VIDEO SECTION */}

          <div className="min-w-0">

            {/* REMOTE VIDEO */}

            <div className="relative min-h-[420px] overflow-hidden rounded-2xl border border-[#DCE5DF] bg-[#263B35] shadow-lg md:min-h-[560px]">

              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />

              {/* Waiting message */}

              {status !== "Connected" && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#263B35]/70">
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#DCE6DF] text-3xl font-bold text-[#344E41]">
                      {(activeCall?.username || "U")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <p className="text-lg font-semibold text-white">
                      {activeCall?.username || `User ${userId}`}
                    </p>

                    <p className="mt-2 text-sm text-[#DCE6DF]">
                      {status}
                    </p>
                  </div>
                </div>
              )}

              {/* REMOTE USER NAME */}

              <div className="absolute left-5 top-5 rounded-lg bg-[#263B35]/80 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm">
                {activeCall?.username || "Other user"}
              </div>

              {/* LOCAL VIDEO PREVIEW */}

              <div className="absolute bottom-24 right-4 h-32 w-44 overflow-hidden rounded-xl border-2 border-white/80 bg-[#344E41] shadow-xl sm:bottom-24 sm:right-6 sm:h-40 sm:w-56">

                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full scale-x-[-1] object-cover"
                />

                {!cameraOn && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#344E41]">
                    <VideoOff size={28} className="text-white" />
                  </div>
                )}

                <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-2 py-1 text-xs text-white">
                  You
                </span>

              </div>

              {/* CALL CONTROLS */}

              <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-2xl bg-[#263B35]/95 px-5 py-3 shadow-xl backdrop-blur-md sm:gap-6 sm:px-7">

                <button
                  onClick={toggleCamera}
                  disabled={!localStreamRef.current}
                  title="Toggle camera"
                  className={`flex h-12 w-12 items-center justify-center rounded-xl transition disabled:opacity-50 ${
                    cameraOn
                      ? "bg-white text-[#344E41] hover:bg-[#DCE6DF]"
                      : "bg-red-500 text-white hover:bg-red-600"
                  }`}
                >
                  {cameraOn ? (
                    <Video size={21} />
                  ) : (
                    <VideoOff size={21} />
                  )}
                </button>

                <button
                  onClick={toggleMic}
                  disabled={!localStreamRef.current}
                  title="Toggle microphone"
                  className={`flex h-12 w-12 items-center justify-center rounded-xl transition disabled:opacity-50 ${
                    micOn
                      ? "bg-white text-[#344E41] hover:bg-[#DCE6DF]"
                      : "bg-red-500 text-white hover:bg-red-600"
                  }`}
                >
                  {micOn ? (
                    <Mic size={21} />
                  ) : (
                    <MicOff size={21} />
                  )}
                </button>

                <button
                  onClick={() => finishCall(true)}
                  title="End call"
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600 text-white transition hover:bg-red-700"
                >
                  <PhoneOff size={22} />
                </button>

              </div>

            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

          </div>

          {/* RIGHT SIDEBAR */}

          <aside className="space-y-5">

            {/* PARTICIPANT CARD */}

            <div className="rounded-2xl border border-[#DCE5DF] bg-white p-5 shadow-sm">

              <p className="text-xs font-semibold uppercase tracking-wider text-[#819087]">
                Meeting participant
              </p>

              <div className="mt-4 flex items-center gap-3">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DCE6DF] text-lg font-bold text-[#344E41]">
                  {(activeCall?.username || "U")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-[#263B35]">
                    {activeCall?.username || `User ${userId}`}
                  </h2>

                  <p className="mt-1 text-xs text-[#819087]">
                    Participant
                  </p>
                </div>

              </div>

              <div className="mt-5 space-y-3 border-t border-[#EDF1EE] pt-4">

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#819087]">Username</span>
                  <span className="font-semibold text-[#344E41]">
                    {activeCall?.username || "Unknown"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#819087]">User ID</span>
                  <span className="font-semibold text-[#344E41]">
                    {userId}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#819087]">Call status</span>
                  <span className="font-semibold text-[#426653]">
                    {status}
                  </span>
                </div>

              </div>

            </div>

            {/* CALL INFORMATION */}

            <div className="rounded-2xl border border-[#DCE5DF] bg-white p-5 shadow-sm">

              <h3 className="text-sm font-bold text-[#263B35]">
                Meeting Information
              </h3>

              <div className="mt-4 space-y-4">

                <div>
                  <p className="text-xs text-[#819087]">
                    Meeting type
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#344E41]">
                    Video Meeting
                  </p>
                </div>

                <div className="border-t border-[#EDF1EE] pt-3">
                  <p className="text-xs text-[#819087]">
                    Meeting ID
                  </p>
                  <p className="mt-1 break-all text-sm font-semibold text-[#344E41]">
                    {callId || "Unavailable"}
                  </p>
                </div>

                <div className="border-t border-[#EDF1EE] pt-3">
                  <p className="text-xs text-[#819087]">
                    Your camera
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#344E41]">
                    {cameraOn ? "Enabled" : "Disabled"}
                  </p>
                </div>

                <div className="border-t border-[#EDF1EE] pt-3">
                  <p className="text-xs text-[#819087]">
                    Your microphone
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#344E41]">
                    {micOn ? "Enabled" : "Disabled"}
                  </p>
                </div>

              </div>

            </div>

            {/* MEETING ACTIONS */}

            <div className="rounded-2xl border border-[#DCE5DF] bg-gradient-to-br from-[#E8EFE9] to-[#DCE6DF] p-5">

              <h3 className="text-base font-bold text-[#263B35]">
                Meeting in progress
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#596C62]">
                Your video and audio controls are available below the meeting window.
              </p>

              <button
                onClick={() => finishCall(true)}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#344E41] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#263B35]"
              >
                <PhoneOff size={17} />
                End Meeting
              </button>

            </div>

          </aside>

        </div>

      </div>
    </div>
  );
};

export default VideoCallPage;