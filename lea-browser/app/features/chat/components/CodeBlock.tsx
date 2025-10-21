'use client';

import { useState } from 'react';
import { Highlight, themes } from 'prism-react-renderer';
import { CodeBlockProps } from '../types';

export function CodeBlock({ code, language = 'text', filename }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  return (
    <div className="bg-background border border-border rounded my-3 overflow-hidden">
      {/* Header */}
      <div className="bg-surface h-10 px-4 border-b border-border-subtle flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-text-secondary text-xs font-medium">
            {language.toUpperCase()}
          </span>
          {filename && (
            <span className="text-text-muted text-xs">
              {filename}
            </span>
          )}
        </div>
        <button
          onClick={handleCopy}
          className="text-text-secondary hover:text-text-hover transition-colors text-xs px-2 py-1 rounded hover:bg-surface-hover flex items-center gap-1"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* Code Body */}
      <div className="p-4 max-h-[480px] overflow-y-auto">
        <Highlight
          theme={themes.vsDark}
          code={code}
          language={language}
        >
          {({ className, style, tokens, getLineProps, getTokenProps }) => (
            <pre
              className={`${className} text-[13px] leading-[1.7] font-mono`}
              style={style}
            >
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })}>
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </div>
              ))}
            </pre>
          )}
        </Highlight>
      </div>
    </div>
  );
}
