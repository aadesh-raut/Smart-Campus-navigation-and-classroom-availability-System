import React from 'react';
import { useAuth } from '../context/AuthContext';
import { CampusEventsBox } from '../components/CampusEventsBox';

export function EventsPage({ mode }) {
  const { user, token } = useAuth();
  const currentMode = mode || (user?.role === 'MANAGER' ? 'manager' : user?.role === 'FACULTY' ? 'faculty' : 'student');

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-slide-up p-2 sm:p-4">
      <CampusEventsBox mode={currentMode} token={token} />
    </div>
  );
}
