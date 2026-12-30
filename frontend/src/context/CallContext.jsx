
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

const CallContext = createContext(null);

export const CallProvider = ({ children }) => {
  const navigate = useNavigate();

  // WebSocket references
  const socketRef = useRef(null);
  const connectSocketRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const mountedRef = useRef(false);

  // Call states
  const [connected, setConnected] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);

  // IMPORTANT: Store signals as an array
  const [signals, setSignals] = useState([]);

  const [accepting, setAccepting] = useState(false);

    
  // WEBSOCKET CONNECTION
    

  useEffect(() => {
    mountedRef.current = true;

    const connectSocket = () => {
      const token = localStorage.getItem("access");

      if (!token || !mountedRef.current) return;

      const existing = socketRef.current;

      if (
        existing &&
        (
          existing.readyState === WebSocket.OPEN ||
          existing.readyState === WebSocket.CONNECTING
        )
      ) {
        return;
      }

      console.log("Connecting video call WebSocket...");

      const socket = new WebSocket(
        `ws://localhost:8000/ws/video-call/?token=${encodeURIComponent(token)}`
      );

      socketRef.current = socket;

      socket.onopen = () => {
        if (!mountedRef.current) return;

        console.log("Video call WebSocket connected");

        setConnected(true);

        if (reconnectTimerRef.current) {
          clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = null;
        }
      };

      socket.onmessage = (event) => {
        if (!mountedRef.current) return;

        try {
          const data = JSON.parse(event.data);

          console.log("Video call event received:", data);

          if (data.type === "call_invite") {
            setIncomingCall(data);
          } else {
            // Queue every WebRTC signal.
            setSignals((previous) => [...previous, data]);
          }
        } catch (error) {
          console.error("Invalid video call message:", error);
        }
      };

      socket.onerror = (error) => {
        console.error("Video call WebSocket error:", error);
      };

      socket.onclose = (event) => {
        console.log(
          "Video call WebSocket closed:",
          event.code,
          event.reason
        );

        if (socketRef.current === socket) {
          socketRef.current = null;
          setConnected(false);
        }

        if (
          mountedRef.current &&
          localStorage.getItem("access")
        ) {
          if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
          }

          reconnectTimerRef.current = setTimeout(() => {
            connectSocket();
          }, 1500);
        }
      };
    };

    connectSocketRef.current = connectSocket;

    connectSocket();

    const handleAuthChange = () => {
      connectSocket();
    };

    window.addEventListener("auth-changed", handleAuthChange);

    return () => {
      mountedRef.current = false;

      window.removeEventListener(
        "auth-changed",
        handleAuthChange
      );

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      const socket = socketRef.current;

      socketRef.current = null;

      if (socket) {
        socket.close();
      }

      connectSocketRef.current = null;
      setConnected(false);
    };
  }, []);

    
  // WAIT FOR WEBSOCKET CONNECTION
    

  const waitForSocket = async () => {
    for (let attempt = 0; attempt < 40; attempt++) {
      if (!mountedRef.current) return null;

      let socket = socketRef.current;

      if (
        !socket ||
        socket.readyState === WebSocket.CLOSED
      ) {
        connectSocketRef.current?.();
      }

      socket = socketRef.current;

      if (socket?.readyState === WebSocket.OPEN) {
        return socket;
      }

      await new Promise((resolve) => {
        setTimeout(resolve, 150);
      });
    }

    return null;
  };

    
  // SEND SIGNAL
    

  const sendSignal = async (data) => {
    try {
      const socket = await waitForSocket();

      if (!socket || socket.readyState !== WebSocket.OPEN) {
        console.error("Video call WebSocket is unavailable.");
        return false;
      }

      socket.send(JSON.stringify(data));

      console.log("Video call signal sent:", data.type);

      return true;
    } catch (error) {
      console.error("Unable to send video call signal:", error);
      return false;
    }
  };

    
  // START VIDEO CALL
    

  const startCall = async (user) => {
    const userId = Number(user.user_id);

    if (!userId) {
      alert("Invalid user selected.");
      return;
    }

    if (activeCall) {
      alert("You are already in a video call.");
      return;
    }

    const callId = crypto.randomUUID();

    const call = {
      call_id: callId,
      user_id: userId,
      username: user.username,
      isInitiator: true,
    };

    const sent = await sendSignal({
      type: "call_invite",
      target_id: userId,
      call_id: callId,
    });

    if (!sent) {
      alert("Video call server is unavailable. Please try again.");
      return;
    }

    setSignals([]);

    setActiveCall(call);

    navigate(
      `/video-call/${userId}?callId=${encodeURIComponent(callId)}&initiator=1`
    );
  };

    
  // ACCEPT INCOMING CALL
    

  const acceptCall = async () => {
    if (!incomingCall || accepting || activeCall) return;

    setAccepting(true);

    try {
      const call = {
        call_id: incomingCall.call_id,
        user_id: incomingCall.sender_id,
        username: incomingCall.sender_username,
        isInitiator: false,
      };

      const sent = await sendSignal({
        type: "call_accept",
        target_id: incomingCall.sender_id,
        call_id: incomingCall.call_id,
      });

      if (!sent) {
        alert("Unable to connect to the video call server. Please try again.");
        return;
      }

      setSignals([]);

      setActiveCall(call);
      setIncomingCall(null);

      navigate(
        `/video-call/${call.user_id}?callId=${encodeURIComponent(call.call_id)}`
      );
    } finally {
      setAccepting(false);
    }
  };

    
  // REJECT INCOMING CALL
    

  const rejectCall = async () => {
    if (!incomingCall) return;

    const call = incomingCall;

    const sent = await sendSignal({
      type: "call_reject",
      target_id: call.sender_id,
      call_id: call.call_id,
    });

    if (sent) {
      setIncomingCall(null);
    }
  };

    
  // CLEAR CALL
    

  const clearCall = () => {
    setActiveCall(null);
    setSignals([]);
    setIncomingCall(null);
  };

    
  // CONTEXT PROVIDER
    

  return (
    <CallContext.Provider
      value={{
        connected,
        incomingCall,
        activeCall,
        signals,
        accepting,
        startCall,
        acceptCall,
        rejectCall,
        sendSignal,
        clearCall,
      }}
    >
      {children}

      {/* Incoming Call Popup */}

      {incomingCall && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">

          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">

            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-3xl">
              📹
            </div>

            <h2 className="text-xl font-bold text-gray-900">
              Incoming Video Call
            </h2>

            <p className="mt-2 text-gray-600">
              {incomingCall.sender_username} is calling you.
            </p>

            <div className="mt-6 flex gap-3">

              <button
                onClick={rejectCall}
                disabled={accepting}
                className="flex-1 rounded-lg bg-red-500 px-4 py-3 font-semibold text-white hover:bg-red-600 disabled:opacity-50"
              >
                Reject
              </button>

              <button
                onClick={acceptCall}
                disabled={accepting}
                className="flex-1 rounded-lg bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
              >
                {accepting ? "Connecting..." : "Accept"}
              </button>

            </div>
          </div>
        </div>
      )}
    </CallContext.Provider>
  );
};

  
// CUSTOM HOOK
  

export const useCall = () => {
  const context = useContext(CallContext);

  if (!context) {
    throw new Error("useCall must be used inside CallProvider");
  }

  return context;
};