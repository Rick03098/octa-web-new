// [INPUT] react-router-dom的useNavigate和useLocation hooks, DSStrings常量, 样式文件, ArrowLeftIcon/PlusIcon/ArrowUpIcon图标组件, backendApi
// [OUTPUT] ChatView组件, 对话页面的完整UI和交互逻辑, 导航返回主界面操作, 调用后端聊天API
// [POS] 特征层的对话组件, 从主界面进入, 展示对话历史和AI交互功能
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { DSStrings } from '../../constants/strings';
import { ArrowLeftIcon } from '../../components/icons/ArrowLeftIcon';
import { PlusIcon } from '../../components/icons/PlusIcon';
import { ArrowUpIcon } from '../../components/icons/ArrowUpIcon';
import { api } from '../../api/client';
import styles from './ChatView.module.css';

// ============ 聊天 API 类型 ============

// 后端直接返回数据，不包裹在 {code, message, data} 中
interface ChatResponse {
  reply: string;
  session_id: string;
  history_length: number;
  model: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function ChatView() {
  const navigate = useNavigate();
  const location = useLocation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>(() => {
    // 从 localStorage 恢复 session_id，或生成新的
    return localStorage.getItem('chat_session_id') || `session_${Date.now()}`;
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [showTopShadow, setShowTopShadow] = useState(false);
  const hasProcessedInitialMessage = useRef(false); // 防止重复处理初始消息

  // 调用后端聊天 API
  const sendMessageToBackend = async (message: string): Promise<string> => {
    try {
      const response = await api.post<ChatResponse>('/api/chat/qwen/', {
        message,
        session_id: sessionId,
      });

      // 后端直接返回数据，字段是 reply 而非 response
      if (response.reply) {
        // 更新 session_id
        if (response.session_id) {
          setSessionId(response.session_id);
          localStorage.setItem('chat_session_id', response.session_id);
        }
        return response.reply;
      }
      throw new Error('聊天请求失败：无效响应');
    } catch (err: any) {
      console.error('[ChatView] 聊天API调用失败:', err);
      throw err;
    }
  };

  // 从路由状态获取初始消息，如果是自动发送则直接发送
  useEffect(() => {
    // 如果已经处理过初始消息，不再处理
    if (hasProcessedInitialMessage.current) return;

    const initialMessage = location.state?.initialMessage as string | undefined;
    const autoSend = location.state?.autoSend as boolean | undefined;
    
    if (initialMessage) {
      // 标记为已处理
      hasProcessedInitialMessage.current = true;

      if (autoSend) {
        // 自动发送消息
        const userMessage: Message = {
          id: Date.now().toString(),
          role: 'user',
          content: initialMessage,
          timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setIsLoading(true);

        // 调用后端聊天 API
        sendMessageToBackend(initialMessage)
          .then((aiResponse) => {
            const aiMessage: Message = {
              id: (Date.now() + 1).toString(),
              role: 'assistant',
              content: aiResponse,
              timestamp: new Date(),
            };
            setMessages((prev) => [...prev, aiMessage]);
          })
          .catch((err) => {
            // 错误时显示错误消息
            const errorMessage: Message = {
              id: (Date.now() + 1).toString(),
              role: 'assistant',
              content: `抱歉，发生了错误：${err.message || '请稍后重试'}`,
              timestamp: new Date(),
            };
            setMessages((prev) => [...prev, errorMessage]);
          })
          .finally(() => {
            setIsLoading(false);
          });
      } else {
        // 只填充输入框，不自动发送
        setInputValue(initialMessage);
      }
    }
  }, [location.state]);

  // 滚动到底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 监听滚动事件，动态显示/隐藏顶部阴影
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollTop = container.scrollTop;
      // 当滚动位置 > 0 时显示顶部阴影
      setShowTopShadow(scrollTop > 0);
    };

    container.addEventListener('scroll', handleScroll);
    // 初始检查
    handleScroll();
    
    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // 处理返回按钮点击 - 返回到主界面
  const handleBack = () => {
    navigate('/main');
  };

  // 处理输入提交
  const handleSubmit = async () => {
    if (!inputValue.trim() || isLoading) return;

    const messageContent = inputValue.trim();
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageContent,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // 调用后端聊天 API
    try {
      const aiResponse = await sendMessageToBackend(messageContent);
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: any) {
      // 错误时显示错误消息
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `抱歉，发生了错误：${err.message || '请稍后重试'}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // 处理输入框回车
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  return (
    <div className={styles.container}>
      {/* 背景图片 */}
      <img
        src="/images/蓝绿浅.gif"
        alt="背景"
        className={styles.backgroundImage}
        onError={(e) => {
          // 容错处理：如果图片加载失败，显示背景色
          const target = e.target as HTMLImageElement;
          target.style.display = 'none';
        }}
      />

      {/* 返回按钮 - Figma: left=20px, top=49px */}
      <button
        className={styles.backButton}
        onClick={handleBack}
        aria-label={DSStrings.Common.back}
      >
        <ArrowLeftIcon width={24} height={24} color="white" />
      </button>

      {/* 顶部渐变阴影（ScrollShadow效果） */}
      {showTopShadow && (
        <div className={styles.topShadow} />
      )}

      {/* 对话内容区域 */}
      <div 
        ref={messagesContainerRef}
        className={styles.messagesContainer}
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className={
              message.role === 'user'
                ? styles.userMessageContainer
                : styles.assistantMessageContainer
            }
          >
            {message.role === 'assistant' && (
              <div className={styles.messageContent}>
                {message.content.split('\n\n').map((paragraph, paragraphIndex) => {
                  // 计算之前段落的总字符数（用于延迟计算）
                  const previousChars = message.content
                    .split('\n\n')
                    .slice(0, paragraphIndex)
                    .join('')
                    .length;
                  
                  return (
                    <p key={paragraphIndex} className={styles.assistantMessage}>
                      {paragraph.split('').map((char, charIndex) => {
                        // 全局字符索引（从文档开始计算）
                        const globalCharIndex = previousChars + charIndex;
                        return (
                          <span
                            key={charIndex}
                            className={styles.assistantMessageChar}
                            style={{
                              animationDelay: `${globalCharIndex * 0.03}s`,
                            }}
                          >
                            {char === ' ' ? '\u00A0' : char}
                          </span>
                        );
                      })}
                    </p>
                  );
                })}
              </div>
            )}
            {message.role === 'user' && (
              <div className={styles.userMessageBubble}>
                <p className={styles.userMessage}>{message.content}</p>
              </div>
            )}
          </div>
        ))}

        {/* AI 加载动画 - 三个跳动的小球 */}
        {isLoading && (
          <div className={styles.loader}>
            <div className={styles.ball}></div>
            <div className={styles.ball}></div>
            <div className={styles.ball}></div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 底部输入区域 - 参考新的设计 */}
      <div className={styles.inputContainer}>
        {/* 添加按钮 - 左侧圆形按钮 */}
        <button className={styles.addButton} aria-label="添加">
          <PlusIcon width={19.2} height={19.2} color="rgba(113, 96, 101, 1)" />
        </button>

        <div 
          className={styles.composerRoot}
          data-empty={!inputValue}
          data-running={isLoading}
        >
          <div className={styles.composerInner}>
            <input
              type="text"
              className={styles.input}
              placeholder={DSStrings.ChatIntro.placeholder}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
            />
            {/* 发送按钮 - 始终显示白色背景，无输入时禁用 */}
            <button 
              className={`${styles.sendButton} ${inputValue ? styles.sendButtonActive : ''}`}
              aria-label="发送"
              onClick={handleSubmit}
              disabled={!inputValue || isLoading}
            >
              <ArrowUpIcon width={12} height={12} color="rgba(80, 80, 80, 1)" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

