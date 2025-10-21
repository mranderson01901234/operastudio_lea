'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { CodeBlock } from './CodeBlock';
import { MarkdownRendererProps } from '../types';

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`prose prose-invert max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          // Custom terminal output rendering
          div: ({ className, children, ...props }) => {
            if (className === 'terminal-output') {
              return (
                <div className="terminal-output bg-transparent border-none p-0 m-0">
                  {children}
                </div>
              );
            }
            return <div className={className} {...props}>{children}</div>;
          },
          
          // Custom pre element for terminal output
          pre: ({ className, children, ...props }) => {
            if (className?.includes('font-mono')) {
              return (
                <pre className="font-mono text-sm whitespace-pre-wrap bg-transparent border-none p-0 m-0 overflow-x-auto">
                  {children}
                </pre>
              );
            }
            return <pre className={className} {...props}>{children}</pre>;
          },
          
          // Custom code block rendering
          code({ node, inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : 'text';
            
            if (!inline && match) {
              return (
                <CodeBlock
                  code={String(children).replace(/\n$/, '')}
                  language={language}
                />
              );
            }
            
            // Inline code
            return (
              <code
                className="bg-surface-hover border border-border-hover px-1.5 py-0.5 rounded text-text-hover text-sm font-mono"
                {...props}
              >
                {children}
              </code>
            );
          },
          
          // Custom heading styles
          h1: ({ children }) => (
            <h1 className="text-xl font-semibold text-text-hover mb-3 mt-6 first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-lg font-semibold text-text-hover mb-2 mt-5 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-semibold text-text-hover mb-2 mt-4 first:mt-0">
              {children}
            </h3>
          ),
          
          // Custom paragraph styles
          p: ({ children }) => (
            <p className="text-text-hover mb-3 leading-relaxed">
              {children}
            </p>
          ),
          
          // Custom list styles
          ul: ({ children }) => (
            <ul className="list-disc list-inside text-text-hover mb-3 space-y-1">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-inside text-text-hover mb-3 space-y-1">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-text-hover">
              {children}
            </li>
          ),
          
          // Custom link styles with enhanced Read More styling
          a: ({ children, href }) => {
            const isReadMore = children?.toString().toLowerCase().includes('read more');
            return (
              <a
                href={href}
                className={`transition-colors ${
                  isReadMore 
                    ? 'text-cyan-400 hover:text-cyan-300 font-medium underline decoration-2 underline-offset-2' 
                    : 'text-text-hover hover:text-text-primary underline'
                }`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
                {isReadMore && (
                  <svg 
                    className="inline-block w-3 h-3 ml-1" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                )}
              </a>
            );
          },
          
          // Custom blockquote styles
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-border-hover pl-4 py-2 my-3 bg-surface rounded-r">
              <div className="text-text-secondary italic">
                {children}
              </div>
            </blockquote>
          ),
          
          // Custom table styles
          table: ({ children }) => (
            <div className="overflow-x-auto my-4">
              <table className="min-w-full border border-border-hover rounded-lg">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-surface-hover">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="bg-surface">
              {children}
            </tbody>
          ),
          tr: ({ children }) => (
            <tr className="border-b border-border-hover">
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th className="px-4 py-2 text-left text-text-hover font-medium">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-4 py-2 text-text-hover">
              {children}
            </td>
          ),
          
          // Custom strong/emphasis styles with enhanced keyword highlighting
          strong: ({ children }) => (
            <strong className="font-semibold text-brand-primary bg-brand-primary/10 px-1 py-0.5 rounded">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-text-hover">
              {children}
            </em>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
