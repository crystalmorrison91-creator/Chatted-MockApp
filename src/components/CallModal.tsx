import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { Avatar } from './Avatar';
import { RingtonePlayer } from '../utils/audio';
import { PhoneOff, Mic, MicOff, Video, VideoOff, Volume2, RotateCcw } from 'lucide-react';

interface CallModalProps {
  user: User;
  isVideo?: boolean;
  onClose: () => void;
}

export const CallModal: React.FC<CallModalProps> = ({ user, isVideo = false, onClose }) => {
  const [callStatus, setCallStatus] = useState<'calling' | 'connected' | 'ended'>('calling');
  const [seconds, setSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(isVideo);
  const [speakerOn, setSpeakerOn] = useState(true);

  useEffect(() => {
    const ringtone = new RingtonePlayer();
    ringtone.start();

    // Auto connect after 2.8 seconds
    const connectTimer = setTimeout(() => {
      ringtone.stop();
      setCallStatus('connected');
    }, 2800);

    return () => {
      ringtone.stop();
      clearTimeout(connectTimer);
    };
  }, []);

  useEffect(() => {
    let interval: number | null = null;
    if (callStatus === 'connected') {
      interval = window.setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callStatus]);

  const formatDuration = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    setCallStatus('ended');
    setTimeout(() => {
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 text-white backdrop-blur-md animate-fade-in select-none">
      <div className="relative w-full max-w-md h-[100dvh] flex flex-col justify-between p-8 overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute inset-0 bg-radial from-blue-900/40 via-neutral-950 to-black pointer-events-none" />

        {/* Top Header */}
        <div className="relative z-10 flex flex-col items-center mt-6">
          <span className="text-xs uppercase tracking-wider font-semibold text-neutral-400 bg-white/10 px-3 py-1 rounded-full mb-3 backdrop-blur-xs">
            {isVideo ? 'Messenger Video Call' : 'Messenger Audio Call'}
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-white">{user.name}</h2>
          <p className="text-sm text-neutral-300 mt-1">
            {callStatus === 'calling'
              ? 'Calling...'
              : callStatus === 'connected'
              ? formatDuration(seconds)
              : 'Call Ended'}
          </p>
        </div>

        {/* Center Visual */}
        <div className="relative z-10 flex flex-col items-center justify-center my-auto">
          {videoEnabled && callStatus === 'connected' ? (
            <div className="relative w-64 h-80 rounded-3xl overflow-hidden shadow-2xl border border-white/20 bg-neutral-900">
              <img
                src={user.avatar}
                alt={user.name}
                className="w-full h-full object-cover brightness-95"
              />
              <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-medium">
                {user.name}
              </div>
              {/* User preview in corner */}
              <div className="absolute top-3 right-3 w-20 h-28 rounded-xl bg-neutral-800 border-2 border-white/40 overflow-hidden shadow-lg">
                <div className="w-full h-full bg-gradient-to-tr from-blue-600 to-indigo-700 flex items-center justify-center text-xs font-bold">
                  You
                </div>
              </div>
            </div>
          ) : (
            <div className="relative">
              {callStatus === 'calling' && (
                <div className="absolute -inset-4 rounded-full border border-blue-500/40 animate-ping" />
              )}
              <Avatar
                src={user.avatar}
                name={user.name}
                size="2xl"
                className="shadow-2xl ring-4 ring-white/10"
              />
            </div>
          )}
        </div>

        {/* Bottom Call Controls */}
        <div className="relative z-10 flex flex-col items-center gap-6 mb-6">
          <div className="flex items-center justify-center gap-5">
            {/* Speaker Toggle */}
            <button
              onClick={() => setSpeakerOn(!speakerOn)}
              className={`w-13 h-13 rounded-full flex items-center justify-center transition ${
                speakerOn ? 'bg-white/20 text-white' : 'bg-white/10 text-neutral-400'
              } hover:bg-white/30`}
              title="Speaker"
            >
              <Volume2 className="w-6 h-6" />
            </button>

            {/* Video Toggle */}
            <button
              onClick={() => setVideoEnabled(!videoEnabled)}
              className={`w-13 h-13 rounded-full flex items-center justify-center transition ${
                videoEnabled ? 'bg-white text-neutral-900' : 'bg-white/15 text-white'
              } hover:opacity-90`}
              title="Camera"
            >
              {videoEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
            </button>

            {/* Mic Toggle */}
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`w-13 h-13 rounded-full flex items-center justify-center transition ${
                isMuted ? 'bg-red-500 text-white' : 'bg-white/20 text-white'
              } hover:opacity-90`}
              title="Mute"
            >
              {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            {/* End Call Button */}
            <button
              onClick={handleEndCall}
              className="w-15 h-15 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-white flex items-center justify-center shadow-lg transition"
              title="End Call"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
