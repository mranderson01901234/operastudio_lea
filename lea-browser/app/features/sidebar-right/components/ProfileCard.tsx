'use client';

import { ProfileCardProps } from '../types';

export function ProfileCard({ user, onEditProfile, onSignOut }: ProfileCardProps) {
  const getInitials = (name: string) => {
    if (!name || name.trim() === '') {
      // Use first two letters of email if no name
      return user.email.substring(0, 2).toUpperCase();
    }
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getSubscriptionBadge = () => {
    if (user.subscriptionTier === 'pro') {
      return (
        <div className="flex items-center gap-1 text-xs text-text-hover font-medium">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
          </svg>
          Pro
        </div>
      );
    }
    
    if (user.subscriptionTier === 'free' && user.trialEndsAt) {
      const isTrialActive = new Date() < new Date(user.trialEndsAt);
      if (isTrialActive) {
        return (
          <div className="flex items-center gap-1 text-xs text-text-hover font-medium">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
            </svg>
            Pro Trial
          </div>
        );
      }
    }
    
    return (
      <div className="text-xs text-text-secondary font-medium">
        Free
      </div>
    );
  };

  return (
    <div className="p-4 border-b border-border">
      <div className="flex items-center gap-3 mb-3">
        {/* Avatar */}
        <div className="w-10 h-10 bg-surface-hover border border-border-hover rounded flex items-center justify-center">
          {user.avatarUrl ? (
            <img 
              src={user.avatarUrl} 
              alt={user.name}
              className="w-8 h-8 rounded object-cover"
            />
          ) : (
            <span className="text-text-secondary text-sm font-medium">
              {getInitials(user.name)}
            </span>
          )}
        </div>
        
        {/* User Info */}
        <div className="flex-1 min-w-0">
          <div className="text-text-hover font-medium text-sm truncate">
            {user.name}
          </div>
          <div className="text-text-secondary text-xs truncate">
            {user.email}
          </div>
        </div>
      </div>

      {/* Subscription Status */}
      <div className="mb-3">
        {getSubscriptionBadge()}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          onClick={onEditProfile}
          className="flex-1 bg-surface-hover border border-border-hover px-3 py-2 rounded text-text-hover text-xs hover:bg-border-hover transition-colors flex items-center justify-center gap-1"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Edit
        </button>
        
        <button
          onClick={onSignOut}
          className="flex-1 bg-surface-hover border border-border-hover px-3 py-2 rounded text-text-hover text-xs hover:bg-border-hover transition-colors flex items-center justify-center gap-1"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Sign Out
        </button>
      </div>
    </div>
  );
}
