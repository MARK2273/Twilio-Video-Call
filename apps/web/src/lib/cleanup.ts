/**
 * Utility functions for cleaning up application state and storage
 */

export function clearAllTwilioData() {
  // Clear session storage
  sessionStorage.removeItem('twilioToken');
  sessionStorage.removeItem('twilioIdentity');
  sessionStorage.removeItem('twilioDisplayName');
  sessionStorage.removeItem('twilioRoom');
  
  // Clear any other Twilio-related data from localStorage if needed
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('twilio-')) {
      keysToRemove.push(key);
    }
  }
  
  keysToRemove.forEach(key => localStorage.removeItem(key));
  
  console.log('Cleared all Twilio data from storage');
}

export function forceCleanup() {
  // Clear all storage
  clearAllTwilioData();
  
  // Clear any cached data
  if ('caches' in window) {
    caches.keys().then(names => {
      names.forEach(name => {
        caches.delete(name);
      });
    });
  }
  
  console.log('Performed force cleanup');
}
