/* ============================================================
   TASKFLOW — APPLICATION LOGIC
   Vanilla ES6+ · No Dependencies
   ============================================================ */

'use strict';

// ── Constants ────────────────────────────────────────────────
let STATE_KEY = 'taskflow_tasks';
const THEME_KEY = 'taskflow_theme';
const UNDO_DURATION = 5000; // 5 seconds

// ── State ────────────────────────────────────────────────────
let tasks = [];
let filter = 'all';       // 'all' | 'active' | 'completed'
let searchQuery = '';
let sortBy = 'dateAdded';  // 'dateAdded' | 'dueDate' | 'category'
let undoTimeout = null;
let deletedTask = null;
let searchDebounceTimer = null;
let prevPct = 0; // Track previous percentage for confetti trigger

// ── DOM References (populated in init) ───────────────────────
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const dom = {};

function cacheDom() {
  dom.headerUser     = $('#headerUser');
  dom.signOutBtn     = $('#signOutBtn');
  dom.taskForm       = $('#taskForm');
  dom.taskInput      = $('#taskInput');
  dom.categorySelect = $('#categorySelect');
  dom.dueDateInput   = $('#dueDateInput');
  dom.taskList       = $('#taskList');
  dom.emptyState     = $('#emptyState');
  dom.emptyTitle     = $('#emptyTitle');
  dom.emptySub       = $('#emptySub');
  dom.progressPct    = $('#progressPct');
  dom.progressBar    = $('#progressBar');
  dom.progressBarWrap= $('#progressBarWrap');
  dom.progressText   = $('#progressText');
  dom.filterPills    = $('#filterPills');
  dom.searchInput    = $('#searchInput');
  dom.searchClear    = $('#searchClear');
  dom.sortSelect     = $('#sortSelect');
  dom.themeToggle    = $('#themeToggle');
  dom.undoToast      = $('#undoToast');
  dom.undoBtn        = $('#undoBtn');
  dom.toastCountdown = $('#toastCountdown');
}


/* ============================================================
   LOCAL STORAGE
   ============================================================ */

function saveTasks() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(tasks));
  } catch (e) {
    // Storage full or unavailable — fail silently
    console.warn('TaskFlow: Could not save to LocalStorage.', e);
  }
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
    // Validate array structure
    if (!Array.isArray(tasks)) tasks = [];
  } catch {
    tasks = [];
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch { /* ignore */ }
}

function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || 'dark';
  } catch {
    return 'dark';
  }
}


/* ============================================================
   TASK CRUD
   ============================================================ */

function addTask(text, category, dueDate) {
  const trimmed = text.trim();
  if (!trimmed) return false;

  const task = {
    id: Date.now(),
    text: trimmed,
    completed: false,
    category: category || '',
    dueDate: dueDate || '',
    createdAt: new Date().toISOString(),
  };

  tasks.unshift(task); // Newest first
  saveTasks();
  renderTasks(task.id); // Pass new ID for entrance animation
  
  // Animate the add button with a quick pulse
  const addBtn = $('#addBtn');
  if (addBtn) {
    addBtn.classList.add('pulse-success');
    setTimeout(() => addBtn.classList.remove('pulse-success'), 400);
  }
  
  return true;
}

function deleteTask(id) {
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return;

  // Store for undo
  deletedTask = { ...tasks[idx] };

  // Animate out, then remove
  const card = dom.taskList.querySelector(`[data-id="${id}"]`);
  if (card) {
    card.classList.add('exiting');
    card.addEventListener('animationend', () => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      renderTasks();
    }, { once: true });
  } else {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
  }

  showUndoToast();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  
  // Animate the checkbox with a satisfying bounce
  const card = dom.taskList.querySelector(`[data-id="${id}"]`);
  if (card) {
    const checkbox = card.querySelector('.task-checkbox');
    if (checkbox) {
      checkbox.classList.add('bounce');
      setTimeout(() => checkbox.classList.remove('bounce'), 400);
    }
  }
  
  renderTasks();
}

function editTask(id, newText) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  const trimmed = newText.trim();
  if (!trimmed) return; // Don't allow empty edits
  task.text = trimmed;
  saveTasks();
  renderTasks();
}


/* ============================================================
   FILTERING, SEARCHING, SORTING
   ============================================================ */

function getFilteredTasks() {
  return tasks.filter(t => {
    // Filter
    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && !t.completed) ||
      (filter === 'completed' && t.completed);

    // Search
    const matchesSearch = searchQuery
      ? t.text.toLowerCase().includes(searchQuery.toLowerCase())
      : true;

    return matchesFilter && matchesSearch;
  });
}

function getSortedTasks(list) {
  const sorted = [...list];
  switch (sortBy) {
    case 'dueDate':
      sorted.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
      break;
    case 'category':
      sorted.sort((a, b) => (a.category || 'zzz').localeCompare(b.category || 'zzz'));
      break;
    case 'dateAdded':
    default:
      // Already newest-first from unshift
      sorted.sort((a, b) => b.id - a.id);
      break;
  }
  return sorted;
}


/* ============================================================
   RENDERING
   ============================================================ */

function renderTasks(newTaskId = null) {
  const filtered = getFilteredTasks();
  const sorted = getSortedTasks(filtered);

  // Clear
  dom.taskList.innerHTML = '';

  if (sorted.length === 0) {
    dom.emptyState.hidden = false;
    // Contextual empty state message
    if (tasks.length === 0) {
      dom.emptyTitle.textContent = 'NO TASKS YET';
      dom.emptySub.textContent = 'ADD ONE ABOVE';
    } else {
      dom.emptyTitle.textContent = 'NO MATCHES';
      dom.emptySub.textContent = 'TRY A DIFFERENT FILTER';
    }
  } else {
    dom.emptyState.hidden = true;
    sorted.forEach((task, index) => {
      const card = createTaskCard(task, task.id === newTaskId, index);
      dom.taskList.appendChild(card);
    });
  }

  updateStats();
}

function createTaskCard(task, isNew = false, index = 0) {
  const card = document.createElement('div');
  card.className = 'task-card' +
    (task.completed ? ' completed' : '') +
    (isNew ? ' entering' : '');
  card.setAttribute('role', 'listitem');
  card.setAttribute('data-id', task.id);
  card.style.position = 'relative';

  // Stagger entrance delay for non-new tasks
  if (!isNew && index > 0) {
    card.style.animationDelay = `${index * 30}ms`;
  }

  // Checkbox
  const checkbox = document.createElement('button');
  checkbox.type = 'button';
  checkbox.className = 'task-checkbox' + (task.completed ? ' checked' : '');
  checkbox.setAttribute('aria-label', task.completed ? 'Mark as incomplete' : 'Mark as complete');
  checkbox.addEventListener('click', () => toggleTask(task.id));

  // Content
  const content = document.createElement('div');
  content.className = 'task-content';

  // Task text
  const textEl = document.createElement('div');
  textEl.className = 'task-text';
  if (searchQuery) {
    textEl.innerHTML = highlightText(task.text, searchQuery);
  } else {
    textEl.textContent = task.text;
  }
  
  // Double-click to edit
  textEl.addEventListener('dblclick', (e) => {
    e.preventDefault();
    startInlineEdit(card, task);
  });
  textEl.title = 'Double-click to edit';

  content.appendChild(textEl);

  // Meta row (category + due date)
  const hasMeta = task.category || task.dueDate;
  if (hasMeta) {
    const meta = document.createElement('div');
    meta.className = 'task-meta';

    if (task.category) {
      const pill = document.createElement('span');
      pill.className = `cat-pill cat-${task.category}`;
      pill.textContent = task.category;
      meta.appendChild(pill);
    }

    if (task.dueDate) {
      const due = document.createElement('span');
      due.className = 'task-due';
      const dueStatus = getDueStatus(task.dueDate);
      due.textContent = dueStatus.label;
      if (dueStatus.class) due.classList.add(dueStatus.class);
      meta.appendChild(due);
    }

    content.appendChild(meta);
  }

  // Actions
  const actions = document.createElement('div');
  actions.className = 'task-actions';
  
  // Edit button
  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-ghost btn-edit';
  editBtn.setAttribute('aria-label', `Edit task: ${task.text}`);
  editBtn.innerHTML = '✎';
  editBtn.style.fontSize = '1rem';
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startInlineEdit(card, task);
  });
  actions.appendChild(editBtn);
  
  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-danger';
  deleteBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
  deleteBtn.innerHTML = '✕';
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteTask(task.id);
  });
  actions.appendChild(deleteBtn);

  card.appendChild(checkbox);
  card.appendChild(content);
  card.appendChild(actions);

  return card;
}

/* ── Inline Edit Mode ─────────────────────────────────────── */
function startInlineEdit(card, task) {
  if (card.classList.contains('editing')) return;
  
  card.classList.add('editing');
  
  const textEl = card.querySelector('.task-text');
  const originalText = task.text;
  
  // Replace text with input
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-edit-input';
  input.value = originalText;
  input.maxLength = 200;
  
  textEl.replaceWith(input);
  input.focus();
  input.select();
  
  function finishEdit(save) {
    card.classList.remove('editing');
    if (save && input.value.trim() && input.value.trim() !== originalText) {
      editTask(task.id, input.value);
    } else {
      // Restore original text
      const newTextEl = document.createElement('div');
      newTextEl.className = 'task-text';
      newTextEl.textContent = originalText;
      newTextEl.addEventListener('dblclick', () => startInlineEdit(card, task));
      newTextEl.title = 'Double-click to edit';
      input.replaceWith(newTextEl);
    }
  }
  
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      finishEdit(true);
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      finishEdit(false);
    }
  });
  
  input.addEventListener('blur', () => finishEdit(true));
}

function highlightText(text, query) {
  if (!query) return escapeHtml(text);
  const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
  return escapeHtml(text).replace(regex, '<mark>$1</mark>');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}


/* ============================================================
   DUE DATE HELPERS
   ============================================================ */

function getDueStatus(dateStr) {
  if (!dateStr) return { label: '', class: '' };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dateStr + 'T00:00:00');
  const diffMs = due - today;
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: `OVERDUE · ${formatDate(dateStr)}`, class: 'overdue' };
  } else if (diffDays === 0) {
    return { label: 'DUE TODAY', class: 'due-today' };
  } else if (diffDays === 1) {
    return { label: 'DUE TOMORROW', class: 'due-tomorrow' };
  } else {
    return { label: formatDate(dateStr), class: '' };
  }
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
}

function countOverdue() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return tasks.filter(t => {
    if (!t.dueDate || t.completed) return false;
    return new Date(t.dueDate + 'T00:00:00') < today;
  }).length;
}


/* ============================================================
   STATS & PROGRESS UPDATES
   ============================================================ */

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const active = total - completed;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const overdue = countOverdue();

  // Animate the percentage number
  animateNumber(dom.progressPct, pct);
  
  dom.progressPct.classList.toggle('has-progress', pct > 0);
  dom.progressBar.style.width = pct + '%';
  dom.progressBarWrap.setAttribute('aria-valuenow', pct);
  dom.progressText.textContent = `${completed} OF ${total} COMPLETED`;

  // Confetti on reaching 100%!
  if (pct === 100 && prevPct < 100 && total > 0) {
    triggerConfetti();
  }
  prevPct = pct;

  // Marquee stats (update both copies)
  updateMarqueeStats({ total, completed, active, pct, overdue });
}

function animateNumber(element, target) {
  const current = parseInt(element.textContent) || 0;
  if (current === target) return;
  
  const duration = 400;
  const startTime = performance.now();
  
  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const value = Math.round(current + (target - current) * eased);
    element.textContent = value;
    if (progress < 1) requestAnimationFrame(step);
  }
  
  requestAnimationFrame(step);
}

function triggerConfetti() {
  const progressSection = $('#progressSection');
  if (!progressSection) return;
  
  const colors = ['#DFE104', '#22C55E', '#3B82F6', '#8B5CF6', '#EF4444', '#F59E0B'];
  const rect = progressSection.getBoundingClientRect();
  
  for (let i = 0; i < 24; i++) {
    const particle = document.createElement('div');
    particle.className = 'confetti-burst';
    particle.style.background = colors[Math.floor(Math.random() * colors.length)];
    particle.style.left = (Math.random() * rect.width) + 'px';
    particle.style.top = (Math.random() * 60) + 'px';
    particle.style.animationDelay = (Math.random() * 0.5) + 's';
    particle.style.width = (4 + Math.random() * 8) + 'px';
    particle.style.height = particle.style.width;
    progressSection.style.position = 'relative';
    progressSection.appendChild(particle);
    
    setTimeout(() => particle.remove(), 1500);
  }
}

function updateMarqueeStats({ total, completed, active, pct, overdue }) {
  const statNodes = document.querySelectorAll('[data-stat]');
  statNodes.forEach(node => {
    const key = node.dataset.stat;
    switch (key) {
      case 'total':     node.textContent = total; break;
      case 'completed': node.textContent = completed; break;
      case 'active':    node.textContent = active; break;
      case 'pct':       node.textContent = pct + '%'; break;
      case 'overdue':   node.textContent = overdue; break;
    }
  });
}


/* ============================================================
   UNDO DELETE SYSTEM
   ============================================================ */

function showUndoToast() {
  // Clear any existing undo
  clearTimeout(undoTimeout);

  // Reset animation
  dom.toastCountdown.style.animation = 'none';
  // Force reflow to restart animation
  void dom.toastCountdown.offsetHeight;
  dom.toastCountdown.style.animation = '';

  dom.undoToast.classList.add('visible');

  undoTimeout = setTimeout(() => {
    hideUndoToast();
    deletedTask = null;
  }, UNDO_DURATION);
}

function hideUndoToast() {
  dom.undoToast.classList.remove('visible');
  clearTimeout(undoTimeout);
}

function undoDelete() {
  if (!deletedTask) return;

  tasks.push(deletedTask);
  deletedTask = null;
  clearTimeout(undoTimeout);
  saveTasks();
  renderTasks();
  hideUndoToast();
}


/* ============================================================
   THEME TOGGLE
   ============================================================ */

function applyTheme(theme) {
  if (theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    dom.themeToggle.setAttribute('aria-label', 'Switch to dark theme');
  } else {
    document.documentElement.removeAttribute('data-theme');
    dom.themeToggle.setAttribute('aria-label', 'Switch to light theme');
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'light' ? 'dark' : 'light';
  applyTheme(next);
  saveTheme(next);
}


/* ============================================================
   SCROLL REVEAL (Intersection Observer)
   ============================================================ */

function initReveal() {
  const revealElements = document.querySelectorAll('.reveal');
  if (!revealElements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target); // One-shot
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );

  revealElements.forEach(el => observer.observe(el));
}


/* ============================================================
   EVENT LISTENERS
   ============================================================ */

function bindEvents() {
  // ── Sign Out ───────────────────────────────────────────
  if (dom.signOutBtn) {
    dom.signOutBtn.addEventListener('click', () => AUTH.signOut());
  }

  // ── Form submit (add task) ──────────────────────────────
  dom.taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = dom.taskInput.value;
    const category = dom.categorySelect.value;
    const dueDate = dom.dueDateInput.value;

    if (addTask(text, category, dueDate)) {
      dom.taskInput.value = '';
      dom.categorySelect.value = '';
      dom.dueDateInput.value = '';
      dom.taskInput.focus();
    }
  });

  // ── Escape to clear input ──────────────────────────────
  dom.taskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dom.taskInput.value = '';
      dom.taskInput.blur();
    }
  });

  // ── Filter pills ───────────────────────────────────────
  dom.filterPills.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;

    // Update active state
    dom.filterPills.querySelectorAll('.filter-pill').forEach(p => {
      p.classList.remove('active');
      p.setAttribute('aria-selected', 'false');
    });
    pill.classList.add('active');
    pill.setAttribute('aria-selected', 'true');

    filter = pill.dataset.filter;
    renderTasks();
  });

  // ── Search input (debounced) ───────────────────────────
  dom.searchInput.addEventListener('input', () => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      searchQuery = dom.searchInput.value.trim();
      dom.searchClear.hidden = !searchQuery;
      renderTasks();
    }, 200);
  });

  dom.searchClear.addEventListener('click', () => {
    dom.searchInput.value = '';
    searchQuery = '';
    dom.searchClear.hidden = true;
    renderTasks();
    dom.searchInput.focus();
  });

  dom.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dom.searchInput.value = '';
      searchQuery = '';
      dom.searchClear.hidden = true;
      renderTasks();
      dom.searchInput.blur();
    }
  });

  // ── Sort dropdown ──────────────────────────────────────
  dom.sortSelect.addEventListener('change', () => {
    sortBy = dom.sortSelect.value;
    renderTasks();
  });

  // ── Theme toggle ───────────────────────────────────────
  dom.themeToggle.addEventListener('click', toggleTheme);

  // ── Undo button ────────────────────────────────────────
  dom.undoBtn.addEventListener('click', undoDelete);

  // ── Global keyboard shortcuts ──────────────────────────
  document.addEventListener('keydown', (e) => {
    // Ctrl+Z → Undo delete
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      if (deletedTask) {
        e.preventDefault();
        undoDelete();
      }
    }
    
    // "/" → Focus search
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
      const activeTag = document.activeElement.tagName;
      if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
        e.preventDefault();
        dom.searchInput.focus();
      }
    }
    
    // "N" → Focus task input (new task)
    if (e.key === 'n' && !e.ctrlKey && !e.metaKey) {
      const activeTag = document.activeElement.tagName;
      if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
        e.preventDefault();
        dom.taskInput.focus();
      }
    }
  });
}


/* ============================================================
   INITIALIZATION
   ============================================================ */

function init() {
  // Check Auth
  AUTH.requireAuth();
  
  const session = AUTH.getSession();
  if (!session) return;
  
  STATE_KEY = `taskflow_tasks_${session.userId}`;

  // Cache DOM references
  cacheDom();

  // Set user greeting
  if (dom.headerUser) {
    dom.headerUser.textContent = `HI, ${session.name.toUpperCase()}`;
  }

  // Load theme
  const savedTheme = loadTheme();
  applyTheme(savedTheme);

  // Load tasks
  loadTasks();

  // Initial render
  renderTasks();

  // Bind events
  bindEvents();

  // Scroll reveal
  initReveal();

  // Set minimum date on date input to today
  const today = new Date().toISOString().split('T')[0];
  if (dom.dueDateInput) {
    dom.dueDateInput.min = today;
  }
}

// Fire on DOM ready
document.addEventListener('DOMContentLoaded', init);
