import React from 'react';
import { GroundingChunk, Message, MessageType, Sender } from '../types';

interface ChatBubbleProps {
  message: Message;
}

const SearchResultContent: React.FC<{ content: GroundingChunk[] }> = ({ content }) => {
    if (!content || content.length === 0) return null;
    return (
        <div className="mt-2 p-3 bg-gray-700 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-teal-400" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.332a5.5 5.5 0 1111.336 2.306 1 1 0 10.832 1.832A7.5 7.5 0 102.5 10a1 1 0 102 0 5.5 5.5 0 01-.168-1.668z" clipRule="evenodd" />
                </svg>
                <p className="font-sans text-sm font-semibold text-teal-300">Search Results</p>
            </div>
            <ul className="space-y-2">
                {content.map((chunk, index) => (
                    <li key={index}>
                        <a 
                            href={chunk.web.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-blue-300 hover:text-blue-200 hover:underline break-all"
                        >
                            {chunk.web.title || chunk.web.uri}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const ChatBubble: React.FC<ChatBubbleProps> = ({ message }) => {
  const isUser = message.sender === Sender.User;
  const isSystem = message.sender === Sender.System;

  if (isSystem) {
    if (message.type === MessageType.SearchResult) {
      return (
        <div className="my-2 flex justify-center">
          <div className="w-full max-w-md md:max-w-lg lg:max-w-2xl">
            <SearchResultContent content={message.content} />
          </div>
        </div>
      );
    }
    const isError = message.type === MessageType.Error;
    return (
        <div className="my-2 flex justify-center">
            <div className={`text-xs px-3 py-1 rounded-full ${isError ? 'bg-red-800 text-red-200' : 'bg-gray-700 text-gray-300'}`}>
                {message.content}
            </div>
        </div>
    );
  }

  const alignment = isUser ? 'justify-end' : 'justify-start';
  const bubbleColor = isUser ? 'bg-[#005c4b]' : 'bg-[#202c33]';

  return (
    <div className={`flex ${alignment} my-1`}>
      <div className={`max-w-md md:max-w-lg lg:max-w-2xl px-4 py-2 rounded-lg text-white shadow-md ${bubbleColor}`}>
        {message.type === MessageType.Text && <p className="whitespace-pre-wrap">{message.content}</p>}
        <div className="text-right text-xs text-gray-400 mt-1">{message.timestamp}</div>
      </div>
    </div>
  );
};

export default ChatBubble;