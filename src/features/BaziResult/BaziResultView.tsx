// [INPUT] React hooks(useState, useEffect, useRef), react-router-dom的useNavigate, components中的ArrowLeftIcon, constants中的DSStrings, stores中的useOnboardingStore, api中的backendApi, 样式文件
// [OUTPUT] BaziResultView组件, 八字结果展示页面的UI和交互逻辑, 显示八字四句话结果, 支持滑动切换4页, 最后一页跳转到权限开启页
// [POS] 特征层的八字结果页面组件, 负责八字结果展示界面渲染和滑动切换, 是引导流程的第六步
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftIcon } from '../../components/icons/ArrowLeftIcon';
import { DSStrings } from '../../constants/strings';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { backendApi } from '../../api/backend';
import type { BaziFourSentencesResponse } from '../../types/models';
import styles from './BaziResultView.module.css';

export function BaziResultView() {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fourSentences, setFourSentences] = useState<BaziFourSentencesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // 滑动相关状态
  const [isSwiping, setIsSwiping] = useState(false);
  const [startX, setStartX] = useState(0);
  const swipeContainerRef = useRef<HTMLDivElement>(null);
  
  // 第四页圆点消失状态
  const [dotsVisible, setDotsVisible] = useState(true);

  // 根据产品文档，4页的key分别是："纳音", "舒适区", "能量来源", "相冲能量"
  const pageKeys = ['纳音', '舒适区', '能量来源', '相冲能量'];
  const isLastPage = currentPage === pageKeys.length - 1;

  // 从 onboardingStore 获取用户输入
  const { birthDate, birthTime, birthLocation, birthTimeString24 } = useOnboardingStore();

  useEffect(() => {
    const fetchBaziResult = async () => {
      try {
        setLoading(true);
        setError(null);

        // 验证用户输入（刷新后 store 会被清空，直接使用占位数据）
        if (!birthDate || !birthTime || !birthLocation) {
          console.log('[BaziResult] 用户数据不完整，使用占位数据');
          setFourSentences({
            day_pillar: '',
            strength_label: '',
            sentences: {
              '纳音': DSStrings.BaziResult.placeholders[0],
              '舒适区': DSStrings.BaziResult.placeholders[1],
              '能量来源': DSStrings.BaziResult.placeholders[2],
              '相冲能量': DSStrings.BaziResult.placeholders[3],
            },
          });
          setLoading(false);
          return;
        }

        const birthTimeStr = birthTimeString24();
        if (!birthTimeStr) {
          throw new Error('出生时间格式错误');
        }

        // 格式化日期为 YYYY-MM-DD
        const birthDateStr = birthDate.toISOString().split('T')[0];

        console.log('[BaziResult] 开始调用后端API...', {
          birth_date: birthDateStr,
          birth_time: birthTimeStr,
          birth_place: birthLocation,
        });

        // 调用后端 API：创建用户 -> 设置生辰 -> 直接获取结构化分析结果
        const result = await backendApi.createProfileAndGetBirthAnalysis({
          birth_date: birthDateStr,
          birth_time: birthTimeStr,
          birth_place: birthLocation,
        });

        console.log('[BaziResult] 后端API返回:', result);

        // 解析 analysis JSON 字符串，提取四个字段映射到四页
        // 后端返回格式: { core_essence, favorable_path, caution_advice, life_wisdom }
        let analysisObj: Record<string, string>;
        try {
          analysisObj = typeof result.analysis === 'string'
            ? JSON.parse(result.analysis)
            : result.analysis;
        } catch {
          // JSON 解析失败，降级为按句号拆分
          const sentences = result.analysis.split('。').filter((s: string) => s.trim());
          analysisObj = {
            core_essence: sentences[0] || '',
            favorable_path: sentences[1] || '',
            caution_advice: sentences[2] || '',
            life_wisdom: sentences[3] || '',
          };
        }

        setFourSentences({
          day_pillar: '',
          strength_label: '',
          sentences: {
            '纳音': analysisObj.core_essence || DSStrings.BaziResult.placeholders[0],
            '舒适区': analysisObj.favorable_path || DSStrings.BaziResult.placeholders[1],
            '能量来源': analysisObj.caution_advice || DSStrings.BaziResult.placeholders[2],
            '相冲能量': analysisObj.life_wisdom || DSStrings.BaziResult.placeholders[3],
          },
        });

      } catch (err: any) {
        console.error('[BaziResult] API调用失败:', err);
        setError(err.message || '获取结果失败，请重试');
        // 降级使用占位数据
        setFourSentences({
          day_pillar: '',
          strength_label: '',
          sentences: {
            '纳音': DSStrings.BaziResult.placeholders[0],
            '舒适区': DSStrings.BaziResult.placeholders[1],
            '能量来源': DSStrings.BaziResult.placeholders[2],
            '相冲能量': DSStrings.BaziResult.placeholders[3],
          },
        });
      } finally {
        setLoading(false);
      }
    };

    fetchBaziResult();
  }, [birthDate, birthTime, birthLocation, birthTimeString24]);

  // 当切换到最后一页时，1.5s后隐藏圆点
  useEffect(() => {
    if (isLastPage) {
      setDotsVisible(true); // 先显示圆点
      const timer = setTimeout(() => {
        setDotsVisible(false); // 1.5s后隐藏
      }, 1500);
      return () => clearTimeout(timer);
    } else {
      setDotsVisible(true); // 非最后一页时显示圆点
    }
  }, [isLastPage]);

  const handleBack = () => {
    navigate('/onboarding/gender');
  };

  const handleContinue = () => {
    navigate('/permissions');
  };

  // 触摸开始
  const handleTouchStart = (e: React.TouchEvent) => {
    setIsSwiping(true);
    setStartX(e.touches[0].clientX);
  };

  // 触摸移动（通过 useEffect 绑定 non-passive 事件）
  const handleTouchMoveNative = (e: TouchEvent) => {
    if (!isSwiping) return;
    e.preventDefault();
  };

  // 绑定 non-passive touchmove 事件以支持 preventDefault
  useEffect(() => {
    const container = swipeContainerRef.current;
    if (!container) return;

    container.addEventListener('touchmove', handleTouchMoveNative, { passive: false });
    return () => {
      container.removeEventListener('touchmove', handleTouchMoveNative);
    };
  });

  // 触摸结束 - 处理滑动切换
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isSwiping) return;
    
    const endX = e.changedTouches[0].clientX;
    const diffX = startX - endX;
    const threshold = 50; // 滑动阈值：50px

    if (Math.abs(diffX) > threshold) {
      if (diffX > 0 && currentPage < pageKeys.length - 1) {
        // 向左滑动，下一页
        setCurrentPage(currentPage + 1);
      } else if (diffX < 0 && currentPage > 0) {
        // 向右滑动，上一页
        setCurrentPage(currentPage - 1);
      }
    }

    setIsSwiping(false);
  };

  // 鼠标事件（用于桌面端测试）
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsSwiping(true);
    setStartX(e.clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isSwiping) return;
    e.preventDefault();
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!isSwiping) return;
    
    const endX = e.clientX;
    const diffX = startX - endX;
    const threshold = 50;

    if (Math.abs(diffX) > threshold) {
      if (diffX > 0 && currentPage < pageKeys.length - 1) {
        setCurrentPage(currentPage + 1);
      } else if (diffX < 0 && currentPage > 0) {
        setCurrentPage(currentPage - 1);
      }
    }

    setIsSwiping(false);
  };

  // 获取当前页的文本内容
  const getCurrentPageText = (): string => {
    if (!fourSentences) return '';
    const key = pageKeys[currentPage];
    return fourSentences.sentences[key] || '';
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingText}>加载中...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorText}>{error}</div>
      </div>
    );
  }

  return (
    <div 
      className={styles.container}
      ref={swipeContainerRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* 背景渐变 - Ellipse 18 */}
      <div className={styles.backgroundEllipse} />
      {/* 背景渐变 - Polygon 2 */}
      <div className={styles.backgroundPolygon} />

      {/* 返回按钮 */}
      <button
        className={styles.backButton}
        onClick={handleBack}
        aria-label={DSStrings.Common.back}
      >
        <ArrowLeftIcon className={styles.backIcon} color="black" width={24} height={24} />
      </button>

      {/* 主要内容文本（非卡片） */}
      <div className={styles.textContainer}>
        <p className={styles.text}>
          {getCurrentPageText()}
        </p>
      </div>

      {/* 圆点指示器（仅显示，不响应点击，最后一页1.5s后渐变消失） */}
      {dotsVisible && (
        <div className={`${styles.dotsContainer} ${isLastPage ? styles.dotsFading : ''}`}>
          {pageKeys.map((_, index) => (
            <div
              key={index}
              className={`${styles.dot} ${index === currentPage ? styles.dotActive : ''}`}
              aria-label={`第${index + 1}页`}
            />
          ))}
        </div>
      )}

      {/* 继续按钮（仅在最后一页显示） */}
      {isLastPage && (
        <button
          className={styles.continueButton}
          onClick={handleContinue}
          aria-label={DSStrings.Common.actionContinue}
        >
          {DSStrings.Common.actionContinue}
        </button>
      )}
    </div>
  );
}
