"use client"; // this registers <Editor> as a Client Component
import "@blocknote/core/fonts/inter.css";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import { useTask } from "@/contexts/TaskContext";
import type { Database } from "@/types/database.types";
import React, { useState, useEffect, useRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";

// Import custom styles last to ensure they override BlockNote's defaults
import "./style.css";

type Task = Database['public']['Tables']['tasks']['Row'];

interface EditorProps {
  task: Task;
}

// Simple component that forces recreation of the editor when task changes
export default function Editor({ task }: EditorProps) {
  // Force component re-creation on task change
  return (
    <EditorWrapper key={task.id} task={task} />
  );
}

function EditorWrapper({ task }: EditorProps) {
  const { updateTask } = useTask();
  const [isLoading, setIsLoading] = useState(true);
  const editorRef = useRef(useCreateBlockNote({
    initialContent: [{
      type: "paragraph",
      content: [],
      props: {
        textAlignment: "left",
        backgroundColor: "none",
        textColor: "default"
      }
    }]
  }));
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isSavingRef = useRef(false);
  const isInitialLoadRef = useRef(true);
  const lastSavedContentRef = useRef<string>("");
  const initialDescriptionRef = useRef(task.description);
  
  // Destructure just what we need from task
  const { id } = task;
  
  // Load content on mount
  useEffect(() => {
    const loadContent = async () => {
      if (!isInitialLoadRef.current) return;
      
      setIsLoading(true);
      const editor = editorRef.current;
      
      try {
        // Add a delay to make the skeleton visible
        await new Promise(resolve => setTimeout(resolve, 1000));

        // First try to load from database (priority)
        if (initialDescriptionRef.current) {
          console.log('Loading content from database');
          const blocks = await editor.tryParseHTMLToBlocks(initialDescriptionRef.current);
          editor.replaceBlocks(editor.document, blocks);
          lastSavedContentRef.current = initialDescriptionRef.current;
          
          // Update local storage with database content
          localStorage.setItem(`task-content-${id}`, JSON.stringify(editor.document));
          console.log('Updated local storage with database content');
        } else {
          // If no database content, try local storage as fallback
          const stored = localStorage.getItem(`task-content-${id}`);
          
          if (stored) {
            console.log('Loading content from local storage (fallback)');
            const content = JSON.parse(stored);
            editor.replaceBlocks(editor.document, content);
          }
        }
      } catch (error) {
        console.error('Failed to load content:', error);
      }
      
      isInitialLoadRef.current = false;
      setIsLoading(false);
    };
    
    loadContent();
  }, [id]);

  // Handle content changes
  useEffect(() => {
    const editor = editorRef.current;
    
    const handleContentChange = async () => {
      if (isSavingRef.current) return;
      
      // Save to local storage immediately
      try {
        localStorage.setItem(`task-content-${id}`, JSON.stringify(editor.document));
      } catch (error) {
        console.error('Failed to save to local storage:', error);
      }
      
      // Debounce database save
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      
      saveTimeoutRef.current = setTimeout(async () => {
        if (isSavingRef.current) return;
        
        try {
          const html = await editor.blocksToHTMLLossy(editor.document);
          // Only save if content has changed
          if (html !== lastSavedContentRef.current) {
            isSavingRef.current = true;
            await updateTask({
              ...task,
              description: html
            });
            lastSavedContentRef.current = html;
            console.log('Saved to database');
          }
        } catch (error) {
          console.error('Failed to save to database:', error);
        } finally {
          isSavingRef.current = false;
        }
      }, 2000);
    };
    
    // Add change listener with proper cleanup
    const unsubscribe = editor.onChange(handleContentChange);
    
    // Cleanup
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [id, task, updateTask]);
  
  if (isLoading) {
    return (
      <div className="px-0 mt-2 space-y-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-4/5" />
        <div className="mt-12"></div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  }
  
  return (
    <div className="h-full flex flex-col">
      <BlockNoteView editor={editorRef.current} />
    </div>
  );
}