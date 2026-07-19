import { useState, useEffect } from "react";
import * as adminApi from "../api/admin";

const CALL_TYPES = [
  { value: "RESUME_REVAMP", label: "Resume Revamp" },
  { value: "JOB_MARKET_GUIDANCE", label: "Job Market Guidance" },
  { value: "MOCK_INTERVIEW", label: "Mock Interview" }
];

const TIMEZONES = [
  { value: "UTC", label: "GMT (UTC)" },
  { value: "IST", label: "IST (UTC+5:30)" }
];

export default function AdminSettings() {
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [callType, setCallType] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [selectedMentor, setSelectedMentor] = useState(null);

  // Scheduling state
  const [timezone, setTimezone] = useState("UTC");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [overlapResult, setOverlapResult] = useState(null);
  const [overlapChecking, setOverlapChecking] = useState(false);
  const [booking, setBooking] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    adminApi.listUsers().then(setUsers).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedUser && callType) {
      adminApi.getRecommendations(selectedUser.id, callType)
        .then(setRecommendations)
        .catch(console.error);
      setSelectedMentor(null);
      setOverlapResult(null);
    } else {
      setRecommendations([]);
    }
  }, [selectedUser, callType]);

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(userSearch.toLowerCase()) || 
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const checkOverlap = async () => {
    if (!selectedUser || !selectedMentor || !date || !startTime || !endTime) return;
    setOverlapChecking(true);
    setOverlapResult(null);
    try {
      // Need ISO dates in UTC for overlap check
      const startDt = new Date(`${date}T${startTime}:00${timezone === "IST" ? "+05:30" : "Z"}`);
      const endDt = new Date(`${date}T${endTime}:00${timezone === "IST" ? "+05:30" : "Z"}`);
      const res = await adminApi.getMutualOverlappingSlots(
        selectedUser.id, 
        selectedMentor.id, 
        startDt.toISOString(), 
        endDt.toISOString()
      );
      setOverlapResult(res.overlap);
    } catch (err) {
      console.error(err);
      setOverlapResult(false);
    } finally {
      setOverlapChecking(false);
    }
  };

  const handleBook = async () => {
    if (!overlapResult) return;
    setBooking(true);
    setMessage("");
    try {
      const parts = date.split("-");
      const formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`; // Convert yyyy-mm-dd to dd-MM-yyyy for backend

      await adminApi.scheduleMeeting({
        title: `${callType.replace(/_/g, ' ')} with ${selectedMentor.name}`,
        userId: selectedUser.id,
        mentorId: selectedMentor.id,
        callType,
        date: formattedDate,
        startTime,
        endTime,
        timezone: timezone === "IST" ? "Asia/Kolkata" : "UTC"
      });
      setMessage("Meeting booked successfully!");
    } catch (err) {
      setMessage("Failed to book meeting: " + (err.message || "Unknown error"));
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4">
      <h1 className="text-2xl font-bold text-white">Book a Call</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column: Selection */}
        <div className="space-y-6">
          <div className="bg-navy-900 border border-navy-700 rounded-xl p-6">
            <h2 className="text-lg font-medium text-white mb-4">1. Select User</h2>
            {!selectedUser ? (
              <div>
                <input
                  type="text"
                  placeholder="Search users..."
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg bg-navy-800 border border-navy-600 text-white mb-4 focus:ring-2 focus:ring-primary-500"
                />
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {filteredUsers.map(u => (
                    <div 
                      key={u.id} 
                      onClick={() => setSelectedUser(u)}
                      className="p-3 rounded bg-navy-800 hover:bg-navy-700 cursor-pointer border border-transparent hover:border-primary-500 transition"
                    >
                      <div className="text-white font-medium">{u.name}</div>
                      <div className="text-slate-400 text-sm">{u.email}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex justify-between items-center bg-navy-800 p-4 rounded-lg">
                <div>
                  <div className="text-white font-medium">{selectedUser.name}</div>
                  <div className="text-slate-400 text-sm">{selectedUser.email}</div>
                </div>
                <button 
                  onClick={() => setSelectedUser(null)}
                  className="text-sm text-red-400 hover:text-red-300"
                >
                  Change
                </button>
              </div>
            )}
          </div>

          <div className="bg-navy-900 border border-navy-700 rounded-xl p-6">
            <h2 className="text-lg font-medium text-white mb-4">2. Select Call Type</h2>
            <select
              value={callType}
              onChange={e => setCallType(e.target.value)}
              className="w-full px-4 py-2 rounded-lg bg-navy-800 border border-navy-600 text-white focus:ring-2 focus:ring-primary-500"
            >
              <option value="">-- Choose Call Type --</option>
              {CALL_TYPES.map(ct => (
                <option key={ct.value} value={ct.value}>{ct.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Right Column: Mentors & Scheduling */}
        <div className="space-y-6">
          <div className="bg-navy-900 border border-navy-700 rounded-xl p-6">
            <h2 className="text-lg font-medium text-white mb-4">3. Recommended Mentors</h2>
            {!selectedUser || !callType ? (
              <p className="text-slate-400 italic">Select a user and call type to see recommendations.</p>
            ) : recommendations.length === 0 ? (
              <p className="text-slate-400">No mentors found.</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {recommendations.map(m => (
                  <div 
                    key={m.id}
                    onClick={() => setSelectedMentor(m)}
                    className={`p-4 rounded-lg border cursor-pointer transition ${selectedMentor?.id === m.id ? 'bg-primary-900/20 border-primary-500' : 'bg-navy-800 border-navy-600 hover:border-slate-500'}`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="font-medium text-white">{m.name}</div>
                      <div className="text-sm font-bold text-primary-400">{m.matchPercentage}% Match</div>
                    </div>
                    <div className="mt-2 text-xs text-slate-300">
                      {m.reasons.map((r, i) => <div key={i}>• {r}</div>)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedMentor && (
            <div className="bg-navy-900 border border-navy-700 rounded-xl p-6">
              <h2 className="text-lg font-medium text-white mb-4">4. Schedule</h2>
              <div className="space-y-4">
                <div className="flex gap-2">
                  {TIMEZONES.map(tz => (
                    <button
                      key={tz.value}
                      onClick={() => setTimezone(tz.value)}
                      className={`flex-1 py-2 rounded-lg font-medium transition ${timezone === tz.value ? 'bg-primary-600 text-navy-900' : 'bg-navy-800 text-slate-300 hover:bg-navy-700'}`}
                    >
                      {tz.label}
                    </button>
                  ))}
                </div>
                
                <input 
                  type="date" 
                  value={date} 
                  onChange={e => {setDate(e.target.value); setOverlapResult(null);}} 
                  className="w-full px-4 py-2 rounded-lg bg-navy-800 border border-navy-600 text-white focus:ring-2 focus:ring-primary-500" 
                />
                
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-xs text-slate-400 mb-1">Start Time</label>
                    <input 
                      type="time" 
                      value={startTime} 
                      onChange={e => {setStartTime(e.target.value); setOverlapResult(null);}} 
                      className="w-full px-4 py-2 rounded-lg bg-navy-800 border border-navy-600 text-white focus:ring-2 focus:ring-primary-500" 
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-slate-400 mb-1">End Time</label>
                    <input 
                      type="time" 
                      value={endTime} 
                      onChange={e => {setEndTime(e.target.value); setOverlapResult(null);}} 
                      className="w-full px-4 py-2 rounded-lg bg-navy-800 border border-navy-600 text-white focus:ring-2 focus:ring-primary-500" 
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-2">
                  <button
                    onClick={checkOverlap}
                    disabled={!date || !startTime || !endTime || overlapChecking}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg disabled:opacity-50"
                  >
                    {overlapChecking ? "Checking..." : "Check Availability"}
                  </button>
                  
                  {overlapResult === true && <span className="text-green-400 font-medium text-sm">✓ Slots align</span>}
                  {overlapResult === false && <span className="text-red-400 font-medium text-sm">✗ Scheduling conflict</span>}
                </div>

                {message && (
                  <div className={`p-3 rounded-lg text-sm ${message.includes("failed") ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"}`}>
                    {message}
                  </div>
                )}

                <button
                  onClick={handleBook}
                  disabled={!overlapResult || booking}
                  className="w-full py-3 bg-primary-600 hover:bg-primary-500 text-navy-900 font-bold rounded-lg transition disabled:opacity-50 mt-4"
                >
                  {booking ? "Booking..." : "Confirm Booking"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
