 // --- State Management ---
    let users = JSON.parse(localStorage.getItem('deadlineUsers')) || [];
    let currentUser = JSON.parse(localStorage.getItem('deadlineCurrentUser')) || null;
    let reminders = JSON.parse(localStorage.getItem('deadlineReminders')) || [];
    let notifications = JSON.parse(localStorage.getItem('deadlineNotifications')) || [];
    let currentFilter = 'all';
    let editingId = null;
    let isAlarmPlaying = false;
    let alarmReminderId = null;
    let alarmTimeout = null;
    let alarmAudioContext = null;
    let alarmOscillator = null;
    
    // PWA Installation Variables
    let deferredPrompt = null;
    let isAppInstalled = false;
    
    // Calendar state
    let currentCalendarDate = new Date();
    let selectedCalendarDate = null;

    // Initialize Default Settings for New Users
    const defaultSettings = {
      notifications: true,
      sound: true,
      alarm: true,
      aiEnabled: false,
      emailDigest: false,
      theme: 'light',
      accentColor: 'blue'
    };

    // --- PWA Installation Logic ---
    // Listen for beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', (e) => {
      console.log('beforeinstallprompt event fired');
      
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      
      // Stash the event so it can be triggered later
      deferredPrompt = e;
      
      // Show the install button
      showInstallButton();
      
      // Optional: Log the platforms that are supported
      console.log('Supported platforms:', e.platforms);
    });

    // Listen for app installed event
    window.addEventListener('appinstalled', (evt) => {
      console.log('App was installed successfully');
      isAppInstalled = true;
      
      // Hide the install button
      hideInstallButton();
      
      // Clear the deferredPrompt variable
      deferredPrompt = null;
      
      // Show success message
      alert('App installed successfully! You can now access it from your home screen.');
    });

    // Check if app is already installed
    function checkIfAppIsInstalled() {
      // Check if the app is running in standalone mode
      if (window.matchMedia('(display-mode: standalone)').matches) {
        console.log('App is running in standalone mode');
        isAppInstalled = true;
        hideInstallButton();
        return true;
      }
      
      // Check for other indicators
      if (window.navigator.standalone === true) {
        console.log('App is installed (iOS)');
        isAppInstalled = true;
        hideInstallButton();
        return true;
      }
      
      return false;
    }

    // Show install button
    function showInstallButton() {
      const installButton = document.getElementById('installButton');
      if (installButton && !isAppInstalled) {
        installButton.style.display = 'flex';
        installButton.style.animation = 'fadeIn 0.5s ease-in';
      }
    }

    // Hide install button
    function hideInstallButton() {
      const installButton = document.getElementById('installButton');
      if (installButton) {
        installButton.style.display = 'none';
      }
    }

    // Install app function
    function installApp() {
      console.log('Install button clicked');
      
      if (!deferredPrompt) {
        console.log('No deferred prompt available');
        
        // Show instructions for manual installation
        showInstallInstructions();
        return;
      }
      
      // Show the install prompt
      deferredPrompt.prompt();
      
      // Wait for the user to respond to the prompt
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the install prompt');
          isAppInstalled = true;
          hideInstallButton();
        } else {
          console.log('User dismissed the install prompt');
        }
        
        // Clear the deferredPrompt variable
        deferredPrompt = null;
      });
    }

    // Show installation instructions
    function showInstallInstructions() {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      const isAndroid = /Android/.test(navigator.userAgent);
      
      let message = '';
      
      if (isIOS) {
        message = 'To install this app:\n1. Tap the Share button (□ with ↑ arrow)\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add" in the top right';
      } else if (isAndroid) {
        message = 'To install this app:\n1. Tap the menu button (⋮)\n2. Tap "Add to Home screen"\n3. Tap "Add" to confirm';
      } else {
        message = 'To install this app, look for the install option in your browser\'s menu.';
      }
      
      alert(message);
    }

    // Check installability on page load
    function checkInstallability() {
      // Check if app is already installed
      if (checkIfAppIsInstalled()) {
        return;
      }
      
      // If we have a deferred prompt, show install button
      if (deferredPrompt) {
        showInstallButton();
      }
      
      // For browsers that don't support beforeinstallprompt
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      
      if (!isStandalone && isIOS) {
        // iOS doesn't support beforeinstallprompt, so we'll always show the install button
        showInstallButton();
      }
    }

    // Initialize installability check when the app loads
    if (currentUser) {
      setTimeout(checkInstallability, 1000);
    }

    // --- Service Worker Registration ---
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function() {
        // Use relative path for the service worker
        navigator.serviceWorker.register('./sw.js')
          .then(function(registration) {
            console.log('SW registered: ', registration);
            
            // Check if the app is already installed
            if (window.matchMedia('(display-mode: standalone)').matches) {
              console.log('App is already installed');
              document.getElementById('installButton').style.display = 'none';
            }
          })
          .catch(function(registrationError) {
            console.log('SW registration failed: ', registrationError);
            // Fallback: Show install button even if SW fails
            checkInstallability();
          });
      });
    } else {
      console.log('Service workers are not supported');
      checkInstallability();
    }

    // Debug function to check PWA requirements
    function checkPWARequirements() {
      console.log('=== PWA Requirements Check ===');
      console.log('HTTPS:', window.location.protocol === 'https:');
      console.log('Service Worker supported:', 'serviceWorker' in navigator);
      console.log('Manifest:', document.querySelector('link[rel="manifest"]'));
      console.log('Icons:', document.querySelector('link[rel="icon"]'));
      console.log('Theme Color:', document.querySelector('meta[name="theme-color"]'));
      console.log('Viewport:', document.querySelector('meta[name="viewport"]'));
      console.log('Display Mode:', window.matchMedia('(display-mode: standalone)').matches);
      console.log('BeforeInstallPrompt supported:', 'BeforeInstallPromptEvent' in window);
      console.log('================================');
    }

    // Run the check
    setTimeout(checkPWARequirements, 1000);

    // --- Init ---
    if (users.length === 0) {
      users.push({ username: 'demo', password: 'password', email: 'demo@example.com', settings: {...defaultSettings} });
      localStorage.setItem('deadlineUsers', JSON.stringify(users));
    }

    window.onload = function() {
      if (currentUser) {
        // Ensure settings object exists
        currentUser.settings = { ...defaultSettings, ...currentUser.settings };
        applyTheme(currentUser.settings.theme);
        applyAccentColor(currentUser.settings.accentColor);
        showScreen('dashboardScreen');
        initApp();
      } else {
        showScreen('loginScreen');
      }
      
      document.getElementById('searchInput').addEventListener('keyup', (e) => renderReminders(e.target.value));
      
      // Check for overdue reminders on load
      checkDeadlines();
      
      // Initialize audio context for alarm
      initAudioContext();
    };

    function initApp() {
      renderReminders();
      renderNotifications();
      generateCalendar();
      updateStats();
      loadSettings();
      checkAI();
      setInterval(checkDeadlines, 30000); // Check every 30 seconds
    }

    // --- Audio Context Initialization ---
    function initAudioContext() {
      try {
        alarmAudioContext = new (window.AudioContext || window.webkitAudioContext)();
        console.log("Audio context initialized successfully");
      } catch (e) {
        console.error("Audio context not supported:", e);
      }
    }

    // --- Calendar Functions ---
    function generateCalendar() {
      const calendarEl = document.getElementById('calendar');
      const calendarTitleEl = document.getElementById('calendarTitle');
      
      if (!calendarEl) return;
      
      // Set calendar title
      const monthNames = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"];
      calendarTitleEl.textContent = `${monthNames[currentCalendarDate.getMonth()]} ${currentCalendarDate.getFullYear()}`;
      
      // Clear calendar
      calendarEl.innerHTML = '';
      
      // Add weekday headers
      const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      weekdays.forEach(day => {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-weekday';
        dayEl.textContent = day;
        calendarEl.appendChild(dayEl);
      });
      
      // Get first day of month and number of days
      const firstDay = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth(), 1);
      const lastDay = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth() + 1, 0);
      const daysInMonth = lastDay.getDate();
      const startingDay = firstDay.getDay();
      
      // Add days from previous month
      const prevMonthLastDay = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth(), 0).getDate();
      for (let i = startingDay - 1; i >= 0; i--) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day other-month';
        dayEl.textContent = prevMonthLastDay - i;
        calendarEl.appendChild(dayEl);
      }
      
      // Add days of current month
      const today = new Date();
      const userReminders = reminders.filter(r => r.user === currentUser.username);
      
      for (let i = 1; i <= daysInMonth; i++) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        dayEl.textContent = i;
        
        // Check if this day has reminders
        const dayHasReminders = userReminders.some(r => {
          const reminderDate = new Date(r.dueDate);
          return reminderDate.getDate() === i && 
                 reminderDate.getMonth() === currentCalendarDate.getMonth() && 
                 reminderDate.getFullYear() === currentCalendarDate.getFullYear();
        });
        
        // Check if this is today
        if (i === today.getDate() && 
            currentCalendarDate.getMonth() === today.getMonth() && 
            currentCalendarDate.getFullYear() === today.getFullYear()) {
          dayEl.classList.add('today');
        }
        
        // Add reminder indicator
        if (dayHasReminders) {
          dayEl.classList.add('has-reminder');
        }
        
        // Add click event
        dayEl.onclick = () => selectDate(i);
        calendarEl.appendChild(dayEl);
      }
      
      // Add days from next month to complete the grid
      const totalCells = 42; // 6 rows x 7 days
      const remainingCells = totalCells - (startingDay + daysInMonth);
      for (let i = 1; i <= remainingCells; i++) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day other-month';
        dayEl.textContent = i;
        calendarEl.appendChild(dayEl);
      }
      
      // Update selected date reminders
      updateSelectedDateReminders();
    }
    
    function selectDate(day) {
      selectedCalendarDate = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth(), day);
      updateSelectedDateReminders();
      
      // Highlight selected date
      document.querySelectorAll('.calendar-day').forEach(el => {
        el.classList.remove('selected');
        if (parseInt(el.textContent) === day && !el.classList.contains('other-month')) {
          el.classList.add('selected');
        }
      });
    }
    
    function updateSelectedDateReminders() {
      const remindersEl = document.getElementById('selectedDateReminders');
      if (!remindersEl || !selectedCalendarDate) return;
      
      const userReminders = reminders.filter(r => r.user === currentUser.username);
      const dayReminders = userReminders.filter(r => {
        const reminderDate = new Date(r.dueDate);
        return reminderDate.getDate() === selectedCalendarDate.getDate() && 
               reminderDate.getMonth() === selectedCalendarDate.getMonth() && 
               reminderDate.getFullYear() === selectedCalendarDate.getFullYear();
      });
      
      if (dayReminders.length === 0) {
        remindersEl.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-day"></i><p>No reminders for this date</p></div>';
        return;
      }
      
      remindersEl.innerHTML = '';
      dayReminders.forEach(reminder => {
        const reminderEl = document.createElement('div');
        reminderEl.className = 'calendar-reminder-item';
        reminderEl.innerHTML = `
          <div class="calendar-reminder-title">${reminder.title}</div>
          <div class="calendar-reminder-date">${new Date(reminder.dueDate).toLocaleString()}</div>
          <div style="display: flex; gap: 8px; margin-top: 8px;">
            <button onclick="toggleComplete('${reminder.id}')" style="background: var(--success); color: white; border: none; padding: 4px 8px; border-radius: 4px; font-size: 12px; cursor: pointer;">
              <i class="fas fa-check"></i> Complete
            </button>
            <button onclick="editReminder('${reminder.id}')" style="background: var(--primary); color: white; border: none; padding: 4px 8px; border-radius: 4px; font-size: 12px; cursor: pointer;">
              <i class="fas fa-edit"></i> Edit
            </button>
          </div>
        `;
        remindersEl.appendChild(reminderEl);
      });
    }
    
    function changeMonth(direction) {
      currentCalendarDate.setMonth(currentCalendarDate.getMonth() + direction);
      generateCalendar();
    }

    // --- Settings Logic ---
    function loadSettings() {
      if(!currentUser) return;
      const s = currentUser.settings;
      document.getElementById('settingAi').checked = s.aiEnabled;
      document.getElementById('settingNotif').checked = s.notifications;
      document.getElementById('settingSound').checked = s.sound;
      document.getElementById('settingAlarm').checked = s.alarm;
      document.getElementById('settingEmail').checked = s.emailDigest;
      document.getElementById('settingTheme').checked = s.theme === 'dark';
      document.getElementById('profileUsername').value = currentUser.username;

      // Color selection visual state
      document.querySelectorAll('.color-option').forEach(el => el.classList.remove('selected'));
      const colorEl = document.querySelector(`.color-option.bg-${s.accentColor}`);
      if(colorEl) colorEl.classList.add('selected');
    }

    function toggleSetting(key) {
      if (!currentUser) return;
      currentUser.settings[key] = !currentUser.settings[key];
      saveUser();
      if(key === 'aiEnabled') checkAI();
      if(key === 'notifications') {
        if (currentUser.settings.notifications) {
          checkDeadlines(); // Check immediately when enabled
        }
      }
      if(key === 'alarm' && !currentUser.settings.alarm) {
        // If alarm is turned off, stop any playing alarm
        stopAlarm();
      }
    }

    function toggleTheme() {
      if (!currentUser) return;
      const newTheme = document.getElementById('settingTheme').checked ? 'dark' : 'light';
      currentUser.settings.theme = newTheme;
      applyTheme(newTheme);
      saveUser();
    }

    function applyTheme(theme) {
      document.body.setAttribute('data-theme', theme);
    }

    function setAccentColor(color, el) {
      if (!currentUser) return;
      currentUser.settings.accentColor = color;
      applyAccentColor(color);
      saveUser();
      document.querySelectorAll('.color-option').forEach(d => d.classList.remove('selected'));
      el.classList.add('selected');
    }

    function applyAccentColor(color) {
      document.body.className = `color-${color}`;
    }

    function saveUser() {
      localStorage.setItem('deadlineCurrentUser', JSON.stringify(currentUser));
      const idx = users.findIndex(u => u.username === currentUser.username);
      if(idx !== -1) users[idx] = currentUser;
      localStorage.setItem('deadlineUsers', JSON.stringify(users));
    }

    // --- AI Features ---
    function checkAI() {
      const banner = document.getElementById('aiSuggestionBanner');
      if (!currentUser.settings.aiEnabled) {
        banner.style.display = 'none';
        return;
      }

      // Get user's reminders
      const userReminders = reminders.filter(r => r.user === currentUser.username);
      const pendingReminders = userReminders.filter(r => !r.completed);
      const completedReminders = userReminders.filter(r => r.completed);
      
      // Analyze reminders for AI suggestions
      const suggestion = generateAISuggestion(userReminders, pendingReminders, completedReminders);
      
      banner.innerHTML = `
        <div class="ai-banner">
          <div class="ai-icon"><i class="fas ${suggestion.icon}"></i></div>
          <div class="ai-content">
            <h4>AI Assistant</h4>
            <p>${suggestion.message}</p>
          </div>
        </div>
      `;
      banner.style.display = 'block';
    }

    function generateAISuggestion(allReminders, pendingReminders, completedReminders) {
      const now = new Date();
      
      // Case 1: No reminders at all
      if (allReminders.length === 0) {
        return {
          message: "Welcome! Start by adding your first reminder to get organized.",
          icon: "fa-smile"
        };
      }
      
      // Case 2: All reminders completed
      if (pendingReminders.length === 0 && completedReminders.length > 0) {
        return {
          message: "Great job! You've completed all your tasks. Time to add new goals!",
          icon: "fa-trophy"
        };
      }
      
      // Analyze pending reminders
      const overdueReminders = pendingReminders.filter(r => new Date(r.dueDate) < now);
      const todayReminders = pendingReminders.filter(r => {
        const dueDate = new Date(r.dueDate);
        return dueDate.toDateString() === now.toDateString();
      });
      const tomorrowReminders = pendingReminders.filter(r => {
        const dueDate = new Date(r.dueDate);
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return dueDate.toDateString() === tomorrow.toDateString();
      });
      
      // Check for high priority tasks
      const highPriorityReminders = pendingReminders.filter(r => r.priority === "High");
      
      // Check category distribution
      const workReminders = pendingReminders.filter(r => r.category === "Work");
      const personalReminders = pendingReminders.filter(r => r.category === "Personal");
      const academicReminders = pendingReminders.filter(r => r.category === "Academic");
      
      // Find the most urgent reminder
      const sortedByUrgency = [...pendingReminders].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      const mostUrgent = sortedByUrgency.length > 0 ? sortedByUrgency[0] : null;
      
      // Generate suggestions based on analysis
      
      // Case 3: Overdue reminders
      if (overdueReminders.length > 0) {
        return {
          message: `You have ${overdueReminders.length} overdue task${overdueReminders.length > 1 ? 's' : ''}. Focus on completing these first to avoid further delays.`,
          icon: "fa-exclamation-triangle"
        };
      }
      
      // Case 4: Tasks due today
      if (todayReminders.length > 0) {
        return {
          message: `You have ${todayReminders.length} task${todayReminders.length > 1 ? 's' : ''} due today. Prioritize these to stay on track.`,
          icon: "fa-calendar-day"
        };
      }
      
      // Case 5: High priority tasks
      if (highPriorityReminders.length > 0) {
        const highPriorityUrgent = highPriorityReminders.filter(r => new Date(r.dueDate) - now < 86400000 * 3); // Due in 3 days
        if (highPriorityUrgent.length > 0) {
          return {
            message: `You have ${highPriorityUrgent.length} high-priority task${highPriorityUrgent.length > 1 ? 's' : ''} due soon. These should be your top focus.`,
            icon: "fa-flag"
          };
        }
      }
      
      // Case 6: Category-specific suggestions
      if (workReminders.length >= 5) {
        return {
          message: "You have many work tasks. Consider breaking them into smaller, manageable steps.",
          icon: "fa-briefcase"
        };
      }
      
      if (academicReminders.length >= 3) {
        return {
          message: "You have several academic deadlines. Try studying in focused 25-minute sessions with 5-minute breaks.",
          icon: "fa-graduation-cap"
        };
      }
      
      // Case 7: Balanced workload
      if (workReminders.length > 0 && personalReminders.length > 0 && academicReminders.length > 0) {
        return {
          message: "You have a good mix of work, personal, and academic tasks. Try balancing your time across all areas.",
          icon: "fa-balance-scale"
        };
      }
      
      // Case 8: Most urgent task suggestion
      if (mostUrgent) {
        const daysUntilDue = Math.ceil((new Date(mostUrgent.dueDate) - now) / (1000 * 60 * 60 * 24));
        if (daysUntilDue <= 2) {
          return {
            message: `Your task "${mostUrgent.title}" is due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''}. Consider starting on it today.`,
            icon: "fa-clock"
          };
        }
      }
      
      // Case 9: General productivity tip
      const tips = [
        "Try the Pomodoro technique: 25 minutes focused work, 5 minutes break.",
        "Break large tasks into smaller, more manageable steps.",
        "Schedule your most important tasks for when you're most productive.",
        "Review your completed tasks to stay motivated and track progress.",
        "Set specific time blocks for different categories of tasks."
      ];
      
      return {
        message: tips[Math.floor(Math.random() * tips.length)],
        icon: "fa-lightbulb"
      };
    }

    // --- Alarm System ---
    function playAlarm(reminderId, message) {
      if (!currentUser.settings.alarm || isAlarmPlaying) return;
      
      // Show alarm notification
      const alarmNotification = document.getElementById('alarmNotification');
      const alarmMessage = document.getElementById('alarmMessage');
      alarmMessage.textContent = message;
      alarmNotification.style.display = 'flex';
      
      // Play alarm sound using Web Audio API
      if (alarmAudioContext && currentUser.settings.sound) {
        try {
          // Resume audio context if it's suspended
          if (alarmAudioContext.state === 'suspended') {
            alarmAudioContext.resume();
          }
          
          alarmOscillator = alarmAudioContext.createOscillator();
          const gainNode = alarmAudioContext.createGain();
          
          alarmOscillator.connect(gainNode);
          gainNode.connect(alarmAudioContext.destination);
          
          // Set alarm sound properties
          alarmOscillator.frequency.setValueAtTime(800, alarmAudioContext.currentTime);
          alarmOscillator.type = 'sine';
          
          // Create a pulsing effect
          gainNode.gain.setValueAtTime(0.3, alarmAudioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.1, alarmAudioContext.currentTime + 0.5);
          gainNode.gain.exponentialRampToValueAtTime(0.3, alarmAudioContext.currentTime + 1);
          
          alarmOscillator.start(alarmAudioContext.currentTime);
          isAlarmPlaying = true;
          alarmReminderId = reminderId;
          
          // Show alarm controls
          document.getElementById('alarmControls').style.display = 'flex';
          
          // Auto-stop alarm after 2 minutes if not manually stopped
          alarmTimeout = setTimeout(() => {
            stopAlarm();
          }, 120000);
        } catch (e) {
          console.error("Error playing alarm:", e);
        }
      }
    }

    function stopAlarm() {
      // Stop oscillator if playing
      if (alarmOscillator) {
        alarmOscillator.stop();
        alarmOscillator = null;
      }
      
      isAlarmPlaying = false;
      alarmReminderId = null;
      
      // Hide alarm notification and controls
      document.getElementById('alarmNotification').style.display = 'none';
      document.getElementById('alarmControls').style.display = 'none';
      
      // Clear timeout
      if (alarmTimeout) {
        clearTimeout(alarmTimeout);
        alarmTimeout = null;
      }
    }

    function snoozeAlarm() {
      stopAlarm();
      
      // Snooze for 5 minutes
      setTimeout(() => {
        if (alarmReminderId) {
          const reminder = reminders.find(r => r.id === alarmReminderId);
          if (reminder && !reminder.completed) {
            playAlarm(alarmReminderId, `Snoozed: "${reminder.title}" is due!`);
          }
        }
      }, 300000); // 5 minutes
    }

    // --- Notification System ---
    function checkDeadlines() {
      if (!currentUser || !currentUser.settings.notifications) return;
      
      const now = new Date();
      let hasNewNotifications = false;
      
      reminders.filter(r => r.user === currentUser.username && !r.completed).forEach(r => {
        const dueDate = new Date(r.dueDate);
        const timeDiff = dueDate - now;
        const hoursDiff = timeDiff / (1000 * 60 * 60);
        const minutesDiff = timeDiff / (1000 * 60);
        
        // Check if reminder is overdue (past due date)
        if (dueDate < now && !r.notified) {
          const message = `Overdue: "${r.title}" was due on ${dueDate.toLocaleString()}`;
          createNotification(message);
          r.notified = true;
          hasNewNotifications = true;
          
          // Play alarm for overdue tasks
          if (currentUser.settings.alarm) {
            playAlarm(r.id, message);
          }
        }
        // Check if reminder is due within 5 minutes
        else if (minutesDiff <= 5 && minutesDiff > 0 && !r.notified) {
          const message = `Due Now: "${r.title}" is due in ${Math.round(minutesDiff)} minutes`;
          createNotification(message);
          r.notified = true;
          hasNewNotifications = true;
          
          // Play alarm for tasks due in 5 minutes
          if (currentUser.settings.alarm) {
            playAlarm(r.id, message);
          }
        }
        // Check if reminder is due within 1 hour
        else if (hoursDiff <= 1 && hoursDiff > 0 && !r.notified) {
          createNotification(`Due Soon: "${r.title}" is due in less than 1 hour`);
          r.notified = true;
          hasNewNotifications = true;
          
          // Play notification sound
          if (currentUser.settings.sound) {
            playNotificationSound();
          }
        }
        // Check if reminder is due within 24 hours
        else if (hoursDiff <= 24 && hoursDiff > 1 && !r.notified) {
          createNotification(`Upcoming: "${r.title}" is due in ${Math.round(hoursDiff)} hours`);
          r.notified = true;
          hasNewNotifications = true;
        }
      });
      
      if (hasNewNotifications) {
        localStorage.setItem('deadlineReminders', JSON.stringify(reminders));
        renderNotifications();
      }
    }

    function createNotification(message) {
      const newNotification = {
        id: Date.now().toString(),
        user: currentUser.username,
        title: message,
        time: new Date(),
        read: false
      };
      
      notifications.unshift(newNotification);
      localStorage.setItem('deadlineNotifications', JSON.stringify(notifications));
    }

    function playNotificationSound() {
      // Create a simple notification sound using Web Audio API
      if (!alarmAudioContext || !currentUser.settings.sound) return;
      
      try {
        // Resume audio context if it's suspended
        if (alarmAudioContext.state === 'suspended') {
          alarmAudioContext.resume();
        }
        
        const oscillator = alarmAudioContext.createOscillator();
        const gainNode = alarmAudioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(alarmAudioContext.destination);
        
        oscillator.frequency.value = 600;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.2, alarmAudioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, alarmAudioContext.currentTime + 0.3);
        
        oscillator.start(alarmAudioContext.currentTime);
        oscillator.stop(alarmAudioContext.currentTime + 0.3);
      } catch (e) {
        console.error("Error playing notification sound:", e);
      }
    }

    function renderNotifications() {
      const notificationList = document.getElementById('notificationList');
      const notificationBadge = document.getElementById('notificationBadge');
      
      if (!notificationList || !notificationBadge) return;
      
      const userNotifications = notifications
        .filter(n => n.user === currentUser.username)
        .slice(0, 10); // Show only latest 10
      
      notificationList.innerHTML = '';
      
      if (userNotifications.length === 0) {
        notificationList.innerHTML = '<div style="padding: 16px; text-align: center; color: var(--gray-500);">No notifications</div>';
        notificationBadge.style.display = 'none';
        return;
      }
      
      userNotifications.forEach(notification => {
        const notificationElement = document.createElement('div');
        notificationElement.className = `notification-item ${notification.read ? '' : 'unread'}`;
        notificationElement.innerHTML = `
          <div style="font-weight: 600; font-size: 14px;">${notification.title}</div>
          <div style="font-size: 12px; color: var(--gray-500); margin-top: 4px;">
            ${new Date(notification.time).toLocaleString()}
          </div>
        `;
        notificationElement.onclick = () => markNotificationAsRead(notification.id);
        notificationList.appendChild(notificationElement);
      });
      
      // Update badge with count of unread notifications
      const unreadCount = userNotifications.filter(n => !n.read).length;
      if (unreadCount > 0) {
        notificationBadge.textContent = unreadCount > 9 ? '9+' : unreadCount.toString();
        notificationBadge.style.display = 'flex';
      } else {
        notificationBadge.style.display = 'none';
      }
    }

    function markNotificationAsRead(notificationId) {
      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = true;
        localStorage.setItem('deadlineNotifications', JSON.stringify(notifications));
        renderNotifications();
      }
    }

    function toggleNotificationPanel() {
      const panel = document.getElementById('notificationPanel');
      if (panel.style.display === 'block') {
        panel.style.display = 'none';
      } else {
        panel.style.display = 'block';
        // Mark all as read when panel is opened
        notifications.forEach(n => {
          if (n.user === currentUser.username && !n.read) {
            n.read = true;
          }
        });
        localStorage.setItem('deadlineNotifications', JSON.stringify(notifications));
        renderNotifications();
      }
    }

    function clearAllNotifications() {
      if (confirm("Clear all notifications?")) {
        notifications = notifications.filter(n => n.user !== currentUser.username);
        localStorage.setItem('deadlineNotifications', JSON.stringify(notifications));
        renderNotifications();
      }
    }

    // --- Data Options ---
    function exportData() {
      const data = {
        user: currentUser,
        reminders: reminders.filter(r => r.user === currentUser.username),
        notifications: notifications.filter(n => n.user === currentUser.username)
      };
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
      const anchor = document.createElement('a');
      anchor.setAttribute("href", dataStr);
      anchor.setAttribute("download", "deadline_backup.json");
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }

    function clearAllData() {
      if(confirm("WARNING: This will delete all your reminders and settings. This cannot be undone.")) {
        reminders = reminders.filter(r => r.user !== currentUser.username);
        notifications = notifications.filter(n => n.user !== currentUser.username);
        localStorage.setItem('deadlineReminders', JSON.stringify(reminders));
        localStorage.setItem('deadlineNotifications', JSON.stringify(notifications));
        initApp();
        alert("Data cleared.");
      }
    }

    // --- Auth & Basic App Logic ---
    function login() {
      const u = document.getElementById('username').value;
      const p = document.getElementById('password').value;
      const user = users.find(user => user.username === u && user.password === p);
      if (user) {
        currentUser = user;
        localStorage.setItem('deadlineCurrentUser', JSON.stringify(currentUser));
        showScreen('dashboardScreen');
        location.reload(); // Reload to apply settings
      } else {
        document.getElementById('loginError').textContent = "Invalid credentials";
        document.getElementById('loginError').style.display = 'block';
      }
    }

    function registerUser() {
      const u = document.getElementById('regUsername').value;
      const e = document.getElementById('regEmail').value;
      const p = document.getElementById('regPassword').value;
      if(users.some(user => user.username === u)) return alert("Username exists");
      const newUser = { username: u, email: e, password: p, settings: {...defaultSettings} };
      users.push(newUser);
      localStorage.setItem('deadlineUsers', JSON.stringify(users));
      showScreen('loginScreen');
    }

    function logout() {
      currentUser = null;
      localStorage.removeItem('deadlineCurrentUser');
      location.reload();
    }

    function showScreen(id) {
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      document.getElementById(id).classList.add('active');
      if(['dashboardScreen','calendarScreen','settingsScreen'].includes(id)) {
        document.getElementById('appScreen').classList.add('active');
        updateNav(id);
      }
      if(id === 'calendarScreen') generateCalendar();
    }

    function updateNav(id) {
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      if(id === 'dashboardScreen') document.querySelectorAll('.nav-item')[0].classList.add('active');
      if(id === 'calendarScreen') document.querySelectorAll('.nav-item')[1].classList.add('active');
      if(id === 'settingsScreen') document.querySelectorAll('.nav-item')[2].classList.add('active');
    }

    // --- CRUD & Utils ---
    function saveReminder() {
      const title = document.getElementById('title').value;
      const date = document.getElementById('datetime').value;
      if (!title || !date) return alert("Title and Date required");
      
      const obj = {
        title, 
        description: document.getElementById('description').value,
        dueDate: date, 
        category: document.getElementById('category').value,
        priority: document.getElementById('priority').value,
        user: currentUser.username, 
        completed: false, 
        id: editingId || Date.now().toString(),
        notified: false // Reset notification status when saving/editing
      };

      if (editingId) {
        const idx = reminders.findIndex(r => r.id === editingId);
        if(idx !== -1) reminders[idx] = {...reminders[idx], ...obj};
      } else {
        reminders.push(obj);
      }
      
      localStorage.setItem('deadlineReminders', JSON.stringify(reminders));
      showScreen('dashboardScreen');
      initApp();
    }

    function renderReminders(search = '') {
      const list = document.getElementById('reminderList');
      list.innerHTML = '';
      let filtered = reminders.filter(r => r.user === currentUser.username && r.title.toLowerCase().includes(search.toLowerCase()));
      
      if(currentFilter !== 'all') {
        if(currentFilter === 'completed') filtered = filtered.filter(r => r.completed);
        else if(currentFilter === 'pending') filtered = filtered.filter(r => !r.completed);
        else filtered = filtered.filter(r => r.category === currentFilter);
      }
      
      if(!filtered.length) return list.innerHTML = '<div class="empty-state"><i class="fas fa-clipboard-list"></i><p>No reminders found</p></div>';

      filtered.forEach(r => {
        const isOverdue = !r.completed && new Date(r.dueDate) < new Date();
        list.innerHTML += `
          <div class="reminder category-${r.category} ${r.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}">
            <div class="reminder-header"><div class="reminder-title">${r.title}</div><span class="priority-badge">${r.priority}</span></div>
            <div class="reminder-meta"><span>${new Date(r.dueDate).toLocaleString()}</span>${isOverdue ? '⚠️' : ''}</div>
            <div class="reminder-actions">
              <button onclick="toggleComplete('${r.id}')"><i class="fas fa-check"></i></button>
              <button onclick="editReminder('${r.id}')"><i class="fas fa-edit"></i></button>
              <button onclick="deleteReminder('${r.id}')"><i class="fas fa-trash"></i></button>
            </div>
          </div>`;
      });
    }

    function showAddReminder() { editingId = null; document.getElementById('title').value=''; document.getElementById('datetime').value=''; showScreen('addReminderScreen'); }
    function editReminder(id) { editingId = id; const r = reminders.find(r => r.id === id); document.getElementById('title').value=r.title; document.getElementById('datetime').value=r.dueDate; showScreen('addReminderScreen'); }
    function toggleComplete(id) { 
      const r = reminders.find(r => r.id === id); 
      r.completed = !r.completed;
      // Reset notification status when marking as incomplete
      if (!r.completed) {
        r.notified = false;
      } else {
        // If completing a task that has an active alarm, stop the alarm
        if (alarmReminderId === id) {
          stopAlarm();
        }
      }
      localStorage.setItem('deadlineReminders', JSON.stringify(reminders)); 
      initApp(); 
    }
    function deleteReminder(id) { 
      if(confirm('Delete?')) { 
        reminders = reminders.filter(r => r.id !== id); 
        localStorage.setItem('deadlineReminders', JSON.stringify(reminders)); 
        // If deleting a task that has an active alarm, stop the alarm
        if (alarmReminderId === id) {
          stopAlarm();
        }
        initApp(); 
      } 
    }
    function filterReminders(f) { currentFilter = f; document.querySelectorAll('.filter-button').forEach(b => b.classList.remove('active')); event.target.classList.add('active'); renderReminders(); }
    
    function updateStats() {
      const myR = reminders.filter(r => r.user === currentUser.username);
      const comp = myR.filter(r => r.completed).length;
      const pct = myR.length ? Math.round((comp/myR.length)*100) : 0;
      document.getElementById('totalReminders').textContent = myR.length;
      document.getElementById('completedReminders').textContent = comp;
      document.getElementById('progressPercent').textContent = pct + '%';
    }