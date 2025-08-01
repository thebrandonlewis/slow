import React, { useState, useRef, useEffect } from "react";
import type { InputRef } from 'antd/es/input';
import { Input, Button, Select, List, Checkbox, Typography, Space, Popconfirm, message, Tag } from "antd";
import { DeleteOutlined, MenuOutlined, UserOutlined, LogoutOutlined } from "@ant-design/icons";
import { supabase } from './supabaseClient';
import Auth from './Auth';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const { Option } = Select;

type Task = {
  id: number;
  text: string;
  timeslot: number;
  completed: boolean;
  inProgress?: boolean;
};

const TIMESLOTS = [10, 15, 30, 45, 60];

// Add keyframes for zoom-in, pulse, bounce, and confetti burst animation
const zoomInKeyframes = `
@keyframes zoomIn {
  0% { transform: scale(0.95); opacity: 0.5; }
  100% { transform: scale(1); opacity: 1; }
}
@keyframes pulseFade {
  0% { box-shadow: 0 0 0 0 rgba(22,119,255,0.10); background: rgba(22,119,255,0.07); }
  60% { box-shadow: 0 0 0 4px rgba(22,119,255,0.06); background: rgba(22,119,255,0.04); }
  100% { box-shadow: 0 0 0 0 rgba(22,119,255,0); background: transparent; }
}
@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  20% { transform: translateY(-18px); }
  40% { transform: translateY(0); }
  60% { transform: translateY(-8px); }
  80% { transform: translateY(0); }
}
@keyframes confetti {
  0% { opacity: 1; transform: translateY(0) scale(1); }
  80% { opacity: 1; }
  100% { opacity: 0; transform: translateY(60px) scale(0.7); }
}`;
if (typeof document !== 'undefined' && !document.getElementById('zoom-in-keyframes')) {
  const style = document.createElement('style');
  style.id = 'zoom-in-keyframes';
  style.innerHTML = zoomInKeyframes;
  document.head.appendChild(style);
}

// Add style override for ant-list-bordered to set overflow: hidden
if (typeof document !== 'undefined' && !document.getElementById('ant-list-overflow-style')) {
  const style = document.createElement('style');
  style.id = 'ant-list-overflow-style';
  style.innerHTML = `.ant-list-bordered { overflow: hidden !important; }`;
  document.head.appendChild(style);
}

// Add responsive styles for mobile
if (typeof document !== 'undefined' && !document.getElementById('todo-mobile-responsive')) {
  const style = document.createElement('style');
  style.id = 'todo-mobile-responsive';
  style.innerHTML = `
    @media (max-width: 600px) {
      .ant-list-bordered {
        padding: 0 !important;
      }
      .ant-list-item {
        padding: 8px 8px !important;
        font-size: 15px !important;
        min-height: 36px !important;
      }
      .todo-task-content {
        font-size: 15px !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .todo-task-tag {
        min-width: 40px !important;
        font-size: 13px !important;
        padding: 0 6px !important;
      }
      .todo-trash {
        top: 8px !important;
        right: 8px !important;
      }
    }
  `;
  document.head.appendChild(style);
}

// Add custom styles for drag and trash icon buttons and layout
if (typeof document !== 'undefined' && !document.getElementById('todo-custom-buttons')) {
  const style = document.createElement('style');
  style.id = 'todo-custom-buttons';
  style.innerHTML = `
    .todo-icon-btn {
      background: none;
      border: none;
      outline: none;
      box-shadow: none;
      padding: 4px;
      margin: 0;
      cursor: pointer;
      border-radius: 50%;
      transition: box-shadow 0.2s, border 0.2s;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .todo-icon-btn svg {
      font-size: 18px;
      width: 18px;
      height: 18px;
      display: block;
    }
    .todo-icon-btn:focus {
      outline: none;
    }
    /* No hover/outline for drag icon */
    .drag-handle.todo-icon-btn:hover, .drag-handle.todo-icon-btn:focus-visible {
      border: none;
      box-shadow: none;
      background: none;
    }
    .todo-trash-btn {
      color: #ff4d4f;
    }
    .todo-trash-btn:hover, .todo-trash-btn:focus-visible {
      border: 1.5px solid #ff4d4f;
      box-shadow: 0 0 0 2px rgba(255,77,79,0.15);
      background: #fff1f0;
    }
    .ant-list-item {
      padding-left: 10px !important;
      padding: 8px 8px !important;
      font-size: 15px !important;
      min-height: 36px !important;
    }
    .ant-checkbox-wrapper {
      margin-top: 1px !important;
    }
    .todo-task-content {
      font-size: 15px !important;
      padding: 0 !important;
      margin: 0 !important;
    }
    .todo-task-row {
      display: flex;
      width: 100%;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .todo-task-text {
      word-break: break-word;
      flex: 1;
      margin-top: 5px;
      line-height: 1.5;
    }
    .todo-task-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .todo-task-tag {
      min-width: 40px !important;
      text-align: center;
      font-weight: 600;
      font-size: 13px !important;
      margin: 0;
      margin-top: 1px;
      padding: 0 6px !important;
      border: none !important;
      background: #e6f4ff !important;
      color: #1677ff !important;
      box-shadow: none !important;
      vertical-align: middle;
      border-radius: 4px !important;
      height: 22px !important;
      line-height: 20px !important;
      display: inline-flex;
      align-items: center;
      /* ant-tag-processing ant-tag-borderless mimic */
    }
    .todo-task-tag.completed {
      background: #f5f5f5 !important;
      color: #bfbfbf !important;
    }
    .todo-in-progress-badge {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 8px;
      height: 8px;
      background: #1677ff;
      border-radius: 50%;
      z-index: 10;
      box-shadow: 0 0 0 2px rgba(22,119,255,0.2);
    }
    .todo-trash {
      position: relative;
      top: 0;
      right: 0;
      z-index: 3;
    }
    @media (max-width: 600px) {
      .ant-list-bordered {
        padding: 0 !important;
      }
      .todo-trash {
        top: 0 !important;
        right: 0 !important;
      }
      /* All other styles are now unified above */
    }
  `;
  document.head.appendChild(style);
}

function getStableColor(id: number, colorArray: string[]) {
  // Simple hash: use id mod colorArray.length for stable color assignment
  return colorArray[Math.abs(id) % colorArray.length];
}

function DragOverlayTask({ task, index }: any) {
  // Fun, high-contrast, saturated background colors for completed tasks (WCAG AAA compliant with white text)
  const completedBg = [
    '#00C49A', // vivid teal
    '#FFD600', // bright yellow
    '#FF6F00', // deep orange
    '#2979FF', // strong blue
    '#D500F9', // vibrant purple
  ];
  const PRIMARY_COLOR = '#1677ff';
  const isCompleted = task.completed;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '6px 16px',
        minHeight: 40,
        background: PRIMARY_COLOR,
        color: '#fff',
        borderRadius: 12,
        boxShadow: '0 4px 16px rgba(0,0,0,0.15), 0 1.5px 4px rgba(0,0,0,0.10)',
        zIndex: 9999,
        fontSize: 16,
        fontWeight: 500,
      }}
    >
      <Checkbox checked={isCompleted} style={{ marginRight: 12 }} disabled />
      <span
        style={{
          textDecoration: isCompleted ? 'line-through' : 'none',
          color: '#fff',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span>{task.text}</span>
        <Tag
          color={'rgba(0,0,0,0.15)'}
          style={{
            marginLeft: 8,
            minWidth: 56,
            textAlign: 'center',
            fontWeight: 600,
            color: '#fff',
            background: 'rgba(0,0,0,0.15)',
            border: 'none',
          }}
        >
          {task.timeslot} min
        </Tag>
      </span>
    </div>
  );
}

function DraggableTask({ task, index, onToggle, onDelete, onToggleInProgress, userRole, isDragOverlay = false, isHidden = false, justAppended = false }: any) {
  // Guard: if task or index is undefined, return null before any hooks
  if (!task || typeof index !== 'number') return null;

  // Add hover effect for all list items
  const [isHovered, setIsHovered] = useState(false);
  const itemRef = useRef<HTMLDivElement>(null);
  const [itemHeight, setItemHeight] = useState<number | undefined>(undefined);
  const [justCompleted, setJustCompleted] = useState(false);

  useEffect(() => {
    if (itemRef.current && !isDragOverlay && !isHidden) {
      setItemHeight(itemRef.current.offsetHeight);
    }
  }, [isDragOverlay, isHidden]);

  // Detect when a task just became completed
  useEffect(() => {
    if (task.completed) {
      setJustCompleted(true);
      const timeout = setTimeout(() => setJustCompleted(false), 350);
      return () => clearTimeout(timeout);
    } else {
      setJustCompleted(false);
    }
  }, [task.completed]);

  // Only useSortable for incomplete tasks and not in overlay
  let listeners = {};
  let attributes = {};
  let setNodeRef = undefined;
  let isDragging = false;
  let style = {};
  if (!task.completed && !isDragOverlay) {
    const sortable = useSortable({ id: task.id });
    listeners = sortable.listeners || {};
    attributes = sortable.attributes || {};
    setNodeRef = sortable.setNodeRef;
    isDragging = sortable.isDragging;
    style = {
      transform: CSS.Transform.toString(sortable.transform),
      transition: sortable.transition,
      zIndex: isDragging ? 9999 : 'auto',
    };
  }
  // Fun, high-contrast, saturated background colors for completed tasks (WCAG AAA compliant with white text)
  const completedBg = [
    '#00C49A', // vivid teal
    '#FFD600', // bright yellow
    '#FF6F00', // deep orange
    '#2979FF', // strong blue
    '#D500F9', // vibrant purple
  ];
  const PRIMARY_COLOR = '#1677ff';
  const completedStyle = task.completed
    ? { background: getStableColor(task.id, completedBg), color: '#fff', opacity: 1, borderRadius: 0,
        animation: justAppended ? 'zoomIn 0.35s cubic-bezier(0.4,0,0.2,1)' : undefined }
    : {};

  // Drag style: override background and text color when dragging or in overlay
  const dragStyle = (isDragging || isDragOverlay)
    ? {
        background: PRIMARY_COLOR,
        color: '#fff',
        borderRadius: 0,
        boxShadow: '0 4px 16px rgba(0,0,0,0.15), 0 1.5px 4px rgba(0,0,0,0.10)',
        zIndex: 9999,
        transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
      }
    : {};

  // Micro-interaction for completed/incomplete transition
  const transitionStyle = {
    transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
  };

  // Pulse animation for newly added incomplete task (subtle)
  const pulseStyle = justAppended && !task.completed
    ? { animation: 'pulseFade 0.7s cubic-bezier(0.4,0,0.2,1)' }
    : {};

  if (isHidden) {
    // Render a placeholder with the same height and style as the item
    return <div style={{ height: itemHeight || 40, minHeight: 40, borderRadius: 0, margin: '8px 0', background: 'transparent', ...transitionStyle }} />;
  }

  return (
    <List.Item
      ref={el => {
        if (setNodeRef) setNodeRef(el);
        (itemRef as any).current = el;
      }}
      style={{
        userSelect: 'none',
        ...style,
        ...completedStyle,
        ...dragStyle,
        ...transitionStyle,
        ...pulseStyle,
        background: (isDragging || isDragOverlay)
          ? PRIMARY_COLOR
          : (isHovered
              ? (task.completed
                  ? getStableColor(task.id, completedBg)
                  : 'rgba(0,0,0,0.04)')
              : (task.completed
                  ? getStableColor(task.id, completedBg)
                  : undefined)),
        color: (isDragging || isDragOverlay) ? '#fff' : (task.completed ? '#fff' : undefined),
        alignItems: 'flex-start',
        position: 'relative',
        display: 'flex',
        flexDirection: 'row',
        minHeight: 40,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* In Progress Badge - only for incomplete tasks */}
      {!task.completed && task.inProgress && !isDragOverlay && (
        <div 
          className="todo-in-progress-badge"
          onClick={(e) => {
            e.stopPropagation();
            onToggleInProgress(task.id);
          }}
          style={{ cursor: 'pointer' }}
          title="Click to mark as not in progress"
        />
      )}
      {/* Only show drag handle for incomplete tasks and not in overlay */}
      {!task.completed && !isDragOverlay && (
        <button
          {...(listeners || {})}
          {...(attributes || {})}
          className="todo-icon-btn drag-handle"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            marginRight: 12,
            cursor: 'grab',
            color: (isDragging || isDragOverlay) ? '#1677ff' : '#aaa',
            transition: 'color 0.2s',
            marginTop: 0,
            fontSize: 18,
            width: 32,
            height: 32,
            minHeight: 32,
          }}
          tabIndex={0}
          aria-label="Reorder task"
        >
          <MenuOutlined />
        </button>
      )}
      <Checkbox
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        style={{ marginRight: 12, marginTop: 0, minHeight: 32 }}
      />
      <div className="todo-task-content" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start' }}>
        <div className="todo-task-row">
          <span 
            className="todo-task-text" 
            style={{ 
              color: (isDragging || isDragOverlay) ? "#fff" : (task.completed ? "#fff" : undefined), 
              textDecoration: task.completed ? "line-through" : "none",
              cursor: !task.completed && !isDragOverlay ? 'pointer' : 'default',
              fontWeight: task.inProgress ? '600' : 'normal'
            }}
            onClick={() => {
              if (!task.completed && !isDragOverlay && onToggleInProgress) {
                onToggleInProgress(task.id);
              }
            }}
            title={!task.completed && !isDragOverlay ? "Click to mark as in progress" : undefined}
          >
            {task.text}
          </span>
          <span className="todo-task-actions">
            <Tag
              className={`todo-task-tag ${task.completed ? 'completed' : 'incomplete'}`}
              color={task.completed ? 'rgba(0,0,0,0.15)' : '#1677ff'}
              style={{
                '--tag-color': task.completed ? '#bfbfbf' : '#69b1ff',
                '--tag-bg': task.completed ? '#f5f5f5' : '#e6f4ff',
              } as React.CSSProperties}
            >
              {task.timeslot} min
            </Tag>
            {userRole === 'owner' && (
              <span className="todo-trash">
                <Popconfirm
                  title="Delete this task?"
                  onConfirm={() => onDelete(task.id)}
                  okText="Yes"
                  cancelText="No"
                >
                  <button className="todo-icon-btn todo-trash-btn" tabIndex={0} aria-label="Delete task">
                    <DeleteOutlined />
                  </button>
                </Popconfirm>
              </span>
            )}
          </span>
        </div>
      </div>
    </List.Item>
  );
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState("");
  const [timeslot, setTimeslot] = useState<number>(TIMESLOTS[0]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [lastCompletedId, setLastCompletedId] = useState<number | null>(null);
  const [lastAddedId, setLastAddedId] = useState<number | null>(null);
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<'owner' | 'assistant' | null>(null);
  const [loading, setLoading] = useState(true);
  const inputRef = useRef<InputRef>(null);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }: any) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserRole(session.user.id);
      }
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: any, session: any) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchUserRole(session.user.id);
      } else {
        setUserRole(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();
      
      if (error) {
        console.error('Error fetching user role:', error);
        setUserRole('assistant'); // Default to assistant
      } else {
        setUserRole(data.role || 'assistant');
      }
    } catch (error) {
      console.error('Error fetching user role:', error);
      setUserRole('assistant'); // Default to assistant
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const addTask = () => {
    if (!input.trim()) {
      message.warning("Please enter a task.");
      return;
    }
    setTasks(tasks => {
      // Find the index of the first completed task
      const firstCompletedIdx = tasks.findIndex(task => task.completed);
      const newTask = {
        id: Date.now(),
        text: input,
        timeslot,
        completed: false,
      };
      setLastAddedId(newTask.id);
      let newTasks;
      if (firstCompletedIdx === -1) {
        // No completed tasks, insert at the start
        newTasks = [newTask, ...tasks];
      } else {
        // Insert at the start of the incomplete section
        newTasks = [
          newTask,
          ...tasks.slice(0, firstCompletedIdx),
          ...tasks.slice(firstCompletedIdx),
        ];
      }
      return newTasks;
    });
    setInput("");
    setTimeslot(TIMESLOTS[0]);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 0);
  };

  const toggleTask = (id: number) => {
    setTasks(tasks => {
      const idx = tasks.findIndex(task => task.id === id);
      if (idx === -1) return tasks;
      const toggledTask = { ...tasks[idx], completed: !tasks[idx].completed };
      // Remove the toggled task from its current position
      const newTasks = tasks.filter((_, i) => i !== idx);
      if (toggledTask.completed) {
        setLastCompletedId(toggledTask.id);
        // Find the index of the first completed task
        const firstCompletedIdx = newTasks.findIndex(task => task.completed);
        if (firstCompletedIdx === -1) {
          // No completed tasks yet, push to end
          newTasks.push(toggledTask);
        } else {
          // Insert at the start of the completed section
          newTasks.splice(firstCompletedIdx, 0, toggledTask);
        }
      } else {
        // Find the index of the first completed task
        const firstCompletedIdx = newTasks.findIndex(task => task.completed);
        if (firstCompletedIdx === -1) {
          // No completed tasks, push to end
          newTasks.push(toggledTask);
        } else {
          // Insert just before the first completed task
          newTasks.splice(firstCompletedIdx, 0, toggledTask);
        }
      }
      return newTasks;
    });
  };

  const deleteTask = (id: number) => {
    setTasks(tasks => tasks.filter(task => task.id !== id));
  };

  const toggleInProgress = (id: number) => {
    setTasks(tasks => 
      tasks.map(task => 
        task.id === id 
          ? { ...task, inProgress: !task.inProgress }
          : task
      )
    );
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  const handleDragStart = (event: any) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = tasks.findIndex(task => task.id === active.id);
      const newIndex = tasks.findIndex(task => task.id === over?.id);
      setTasks(arrayMove(tasks, oldIndex, newIndex));
    }
  };

  const activeTask = tasks.find(task => task.id === activeId);

  const incompleteTasks = tasks.filter(task => !task.completed);
  const completedTasks = tasks.filter(task => task.completed);

  if (loading) {
    return (
      <div style={{ maxWidth: 500, margin: "40px auto", padding: 24, background: "#fff", borderRadius: 8, boxShadow: "0 2px 8px #f0f1f2", textAlign: 'center' }}>
        <div>Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div style={{ maxWidth: 500, margin: "40px auto", padding: 24, background: "#fff", borderRadius: 8, boxShadow: "0 2px 8px #f0f1f2" }}>
      {/* Header with user info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid #f0f0f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UserOutlined style={{ color: '#1677ff' }} />
          <span style={{ fontWeight: 500 }}>
            {userRole === 'owner' ? 'Owner' : 'Assistant'}
          </span>
        </div>
        <Button 
          type="text" 
          icon={<LogoutOutlined />} 
          onClick={handleSignOut}
          size="small"
        >
          Sign Out
        </Button>
      </div>
      <Space style={{ width: "100%", marginBottom: 9 }} direction="horizontal">
        <Input
          ref={inputRef}
          placeholder="Enter a task"
          value={input}
          onChange={e => setInput(e.target.value)}
          onPressEnter={addTask}
          style={{ flex: 1 }}
        />
        <Select
          value={timeslot}
          onChange={setTimeslot}
          style={{ width: 120 }}
        >
          {TIMESLOTS.map(slot => (
            <Option key={slot} value={slot}>{slot} min</Option>
          ))}
        </Select>
        <Button type="primary" onClick={addTask}>
          Add
        </Button>
      </Space>
      <div style={{ fontSize: 12, color: '#666', marginBottom: 12, textAlign: 'center' }}>
        💡 Click on any incomplete task to mark it as "in progress" (blue badge)
        {userRole === 'assistant' && (
          <div style={{ marginTop: 4, fontSize: 11, color: '#999' }}>
            You can create and update tasks, but only the owner can delete them
          </div>
        )}
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={incompleteTasks.map(task => task.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.length === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 120,
              padding: 24,
              background: '#f0f5ff',
              borderRadius: 12,
              marginBottom: 12,
            }}>
              <span style={{ fontSize: 56, color: '#1677ff', marginBottom: 8 }}>✏️</span>
            </div>
          ) : incompleteTasks.length === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 120,
              padding: 24,
              background: '#f6ffed',
              borderRadius: 12,
              marginBottom: 12,
              position: 'relative',
            }}>
              <span
                style={{
                  fontSize: 72,
                  animation: 'bounce 1.2s cubic-bezier(0.4,0,0.2,1) 2',
                  display: 'inline-block',
                  zIndex: 2,
                  position: 'relative',
                }}
                role="img"
                aria-label="confetti"
              >🎉</span>
            </div>
          ) : (
            <List
              bordered
              dataSource={incompleteTasks}
              locale={{ emptyText: "No tasks yet" }}
              renderItem={(task, index) => (
                <DraggableTask
                  key={task.id}
                  task={task}
                  index={index}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                  onToggleInProgress={toggleInProgress}
                  userRole={userRole}
                  isDragOverlay={false}
                  isHidden={activeId === task.id}
                  justAppended={task.id === lastAddedId}
                />
              )}
            />
          )}
        </SortableContext>
        <DragOverlay>
          {activeTask ? (
            <DragOverlayTask
              task={activeTask}
              index={incompleteTasks.findIndex(t => t.id === activeTask.id)}
            />
          ) : null}
        </DragOverlay>
      </DndContext>
      {/* Render completed tasks below, not sortable */}
      {completedTasks.length > 0 && (
        <List
          bordered
          style={{ marginTop: 12 }}
          dataSource={completedTasks}
          renderItem={(task, index) => (
            <DraggableTask
              key={task.id}
              task={task}
              index={index}
              onToggle={toggleTask}
              onDelete={deleteTask}
              onToggleInProgress={toggleInProgress}
              userRole={userRole}
              isDragOverlay={false}
              isHidden={false}
              justAppended={task.id === lastCompletedId}
            />
          )}
        />
      )}
    </div>
  );
}

export default App;