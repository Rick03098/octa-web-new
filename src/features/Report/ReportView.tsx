// [INPUT] react-router-dom的useNavigate hook, constants中的DSStrings, 样式文件, ArrowLeftIcon图标组件, ReportBottomTabBar组件, localStorage中的env_analysis数据
// [OUTPUT] ReportView组件, 报告阅读页面的完整UI和交互逻辑, 导航至聊天页面的操作(右上角向右箭头按钮和底部对话按钮), 底部固定tab栏提供收藏和分享功能
// [POS] 特征层的报告组件, 连接预览页面和聊天页面, 展示完整的环境分析报告内容, 支持长内容滚动, 底部操作区跟随内容滚动, 底部固定tab栏提供收藏和分享功能
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DSStrings } from '../../constants/strings';
import { ArrowLeftIcon } from '../../components/icons/ArrowLeftIcon';
import { ReportBottomTabBar } from '../../components/ReportBottomTabBar';
import styles from './ReportView.module.css';

// ============ 类型定义 ============

interface EnvAnalysisData {
  env_id: string;
  user_id: string;
  analysis: string; // JSON 字符串: { report, summary }
}

interface AnalysisContent {
  report: string;
  summary: string;
}

interface ReportData {
  title: string;
  date: string;
  content: string;
  imageUrl: string;
}

// ============ 占位数据 ============

const PLACEHOLDER_REPORT: ReportData = {
  title: '环境分析报告',
  date: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }),
  content: '正在加载报告内容...',
  imageUrl: '/images/蓝绿浅.gif',
};

export function ReportView() {
  const navigate = useNavigate();
  const [reportData, setReportData] = useState<ReportData>(PLACEHOLDER_REPORT);
  const [loading, setLoading] = useState(true);

  // 从 localStorage 读取环境分析数据
  useEffect(() => {
    const loadReportData = () => {
      try {
        const envAnalysisStr = localStorage.getItem('env_analysis');
        if (!envAnalysisStr) {
          console.warn('[ReportView] 未找到环境分析数据');
          setLoading(false);
          return;
        }

        const envData: EnvAnalysisData = JSON.parse(envAnalysisStr);
        console.log('[ReportView] 读取环境分析数据:', envData);

        // 解析 analysis JSON 字符串
        let analysisContent: AnalysisContent;
        try {
          analysisContent = JSON.parse(envData.analysis);
        } catch {
          // 如果不是 JSON，直接使用原始字符串
          analysisContent = {
            report: envData.analysis,
            summary: '',
          };
        }

        // 格式化日期
        const now = new Date();
        const dateStr = now.toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
        const timeStr = now.toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        });

        setReportData({
          title: '工位环境分析报告',
          date: `${dateStr} ${timeStr}`,
          content: analysisContent.report || '暂无分析内容',
          imageUrl: '/images/蓝绿浅.gif',
        });
      } catch (err) {
        console.error('[ReportView] 解析报告数据失败:', err);
      } finally {
        setLoading(false);
      }
    };

    loadReportData();
  }, []);

  // 处理右上角对话按钮点击，跳转到对话开启页面
  const handleChat = () => {
    navigate('/chat-intro');
  };

  // 处理收藏按钮点击
  const handleBookmark = () => {
    // TODO: 实现收藏功能
    console.log('Bookmark clicked');
  };

  // 处理分享按钮点击
  const handleShare = () => {
    // TODO: 实现分享功能
    console.log('Share clicked');
  };

  // 加载状态显示
  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <button className={styles.chatNavButton} onClick={handleChat} aria-label="对话">
            <ArrowLeftIcon width={24} height={24} color="black" className={styles.arrowRightIcon} />
          </button>
        </div>
        <div className={styles.loadingContainer}>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* 顶部白色背景 header */}
      <div className={styles.header}>
        {/* 对话按钮（右上角向右箭头）- Figma: left=341px, top=68px, 24x24px */}
        <button className={styles.chatNavButton} onClick={handleChat} aria-label="对话">
          <ArrowLeftIcon
            width={24}
            height={24}
            color="black"
            className={styles.arrowRightIcon}
          />
        </button>
      </div>

      {/* 滚动内容区域 */}
      <div className={styles.scrollContainer}>
        {/* 顶部图片容器 - Figma: height=211px */}
        <div className={styles.imageContainer}>
          <img
            src={reportData.imageUrl}
            alt="环境照片"
            className={styles.image}
            onError={(e) => {
              // 容错处理：如果图片加载失败，隐藏图片
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
            }}
          />
        </div>

        {/* 报告内容区域 - 白色背景卡片 */}
        <div className={styles.contentCard}>
          {/* 报告标题 - Figma: Noto Serif SC, Regular, 18px, black */}
          <h1 className={styles.title}>{reportData.title}</h1>

          {/* 日期 - Figma: Noto Serif SC, Regular, 12px, #828282 */}
          <p className={styles.date}>{reportData.date}</p>

          {/* 报告内容文本 - Figma: left=32px, Source Han Serif SC, Regular, 18px, line-height: 28px */}
          <div className={styles.content}>
            {reportData.content.split('\n').map((paragraph, index) => (
              <p key={index} className={styles.paragraph}>
                {paragraph || '\u00A0'}
              </p>
            ))}
          </div>

          {/* 底部操作区域 - 跟随内容滚动 - Figma: Component 3 */}
          <div className={styles.footer}>
            {/* "更多问题?" 文本 */}
            <p className={styles.moreQuestions}>{DSStrings.Report.moreQuestions}</p>

            {/* 向下箭头 - 24x24px, 旋转 270deg */}
            <div className={styles.arrowDown}>
              <ArrowLeftIcon
                width={24}
                height={24}
                color="black"
                className={styles.arrowDownIcon}
              />
            </div>

            {/* "对话" 按钮 - Figma: width=340px, height=58px */}
            <button className={styles.chatButton} onClick={handleChat}>
              {DSStrings.Report.actionChat}
            </button>
          </div>
        </div>

        {/* 底部间距，为底部 tab 栏留出空间 */}
        <div className={styles.bottomSpacer} />
      </div>

      {/* 底部固定 tab 栏 */}
      <ReportBottomTabBar
        onBookmarkClick={handleBookmark}
        onShareClick={handleShare}
      />
    </div>
  );
}
