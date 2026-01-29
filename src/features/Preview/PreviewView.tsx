// [INPUT] react-router-dom的useNavigate, constants中的DSStrings, localStorage中的env_analysis数据, 样式文件
// [OUTPUT] PreviewView组件, 报告预览页面的UI和交互逻辑, 导航至报告阅读页面
// [POS] 特征层的预览组件, 连接加载页面和报告阅读页面, 展示报告关键词预览和开启按钮
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DSStrings } from '../../constants/strings';
import styles from './PreviewView.module.css';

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

// ============ 工具函数 ============

/**
 * 从摘要中提取关键词短语
 * 策略：按标点符号分割，取前 5 个短语
 */
function extractKeywords(summary: string): string[] {
  if (!summary) return [];

  // 按中文标点分割
  const phrases = summary
    .split(/[，。；！？、\n]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && s.length <= 20); // 过滤太长的短语

  // 取前 5 个
  return phrases.slice(0, 5);
}

export function PreviewView() {
  const navigate = useNavigate();
  const [keywords, setKeywords] = useState<string[]>([]);

  // 从 localStorage 读取环境分析数据并提取关键词
  useEffect(() => {
    try {
      const envAnalysisStr = localStorage.getItem('env_analysis');
      if (!envAnalysisStr) {
        console.warn('[PreviewView] 未找到环境分析数据');
        return;
      }

      const envData: EnvAnalysisData = JSON.parse(envAnalysisStr);

      // 解析 analysis JSON 字符串
      let analysisContent: AnalysisContent;
      try {
        analysisContent = JSON.parse(envData.analysis);
      } catch {
        analysisContent = { report: '', summary: envData.analysis };
      }

      // 从 summary 提取关键词
      const extracted = extractKeywords(analysisContent.summary);
      if (extracted.length > 0) {
        setKeywords(extracted);
      }
    } catch (err) {
      console.error('[PreviewView] 解析分析数据失败:', err);
    }
  }, []);

  // 处理"开启"按钮点击，跳转到报告阅读页面
  const handleOpen = () => {
    navigate('/report');
  };

  // 关键词位置配置（与原设计保持一致）
  const keywordPositions = [
    { top: '206.5px', left: '128px' },
    { top: '261.5px', left: '265px' },
    { top: '316.5px', left: '128px' },
    { top: '371.5px', left: '265px' },
    { top: '465.5px', left: '194px' },
  ];

  // 使用后端数据或回退到默认占位文案
  const displayKeywords = keywords.length > 0
    ? keywords
    : [
        DSStrings.Preview.titleSpring,
        DSStrings.Preview.subtitleSpring,
        DSStrings.Preview.titleLight,
        DSStrings.Preview.subtitleLight,
        DSStrings.Preview.titleWander,
      ];

  return (
    <div className={styles.container}>
      {/* 背景渐变图片 - Figma: top=221px, left=-7px, width=400px, height=313.33px */}
      <div className={styles.gradientContainer}>
        <img
          src="/images/708-17842.png"
          alt="背景渐变"
          className={styles.gradientImage}
          onError={(e) => {
            // 容错处理：如果 Figma MCP 服务器不可用，隐藏图片
            const target = e.target as HTMLImageElement;
            target.style.display = 'none';
          }}
        />
      </div>

      {/* 关键词文本列表 - 动态渲染 */}
      {displayKeywords.map((keyword, index) => (
        <div
          key={index}
          className={styles.keyword}
          style={keywordPositions[index] || keywordPositions[0]}
        >
          {keyword}
        </div>
      ))}

      {/* "开启"按钮 - Figma: top=630px, left=142px, width=110px, height=55px, 中心点在 197px */}
      <button className={styles.openButton} onClick={handleOpen}>
        {DSStrings.Preview.actionOpen}
      </button>
    </div>
  );
}

