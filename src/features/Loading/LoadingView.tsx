// [INPUT] react-router-dom的useNavigate, React hooks, constants中的DSStrings, stores, api, utils
// [OUTPUT] LoadingView组件, 加载页面的UI(支持多个加载状态), 自动循环切换加载页2-4, API调用完成后导航至预览页面
// [POS] 特征层的加载组件, 连接方向获取页面和报告预览页面, 负责调用环境上传API并展示加载状态
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { DSStrings } from '../../constants/strings';
import { useCaptureStore } from '../../stores/captureStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { backendApi } from '../../api/backend';
import { degreesToDirection } from '../../utils/directionUtils';
import styles from './LoadingView.module.css';

export function LoadingView() {
  const navigate = useNavigate();
  const [loadingStage, setLoadingStage] = useState<'stage1' | 'stage2' | 'stage3' | 'stage4'>('stage1');
  const [apiCompleted, setApiCompleted] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const cycleCountRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const apiCalledRef = useRef(false);

  // 从 store 获取拍摄的图片和方向数据
  const { imageBlob, imageMimeType, clearCapture } = useCaptureStore();
  const { orientationDegrees } = useOnboardingStore();

  // 调用环境上传 API
  useEffect(() => {
    if (apiCalledRef.current) return;
    apiCalledRef.current = true;

    const uploadEnvironment = async () => {
      try {
        // 检查是否有拍摄的图片
        if (!imageBlob) {
          console.warn('[Loading] 没有拍摄的图片，跳过上传');
          setApiCompleted(true);
          return;
        }

        // 转换角度为方向枚举
        const direction = degreesToDirection(orientationDegrees ?? 0);
        console.log('[Loading] 开始上传环境图片...', {
          direction,
          orientationDegrees,
          blobSize: imageBlob.size,
        });

        // 创建 File 对象
        const file = new File(
          [imageBlob],
          'environment.jpg',
          { type: imageMimeType || 'image/jpeg' }
        );

        // 调用 API
        const result = await backendApi.uploadEnvironmentAndAnalyze({
          direction,
          photo: file,
        });

        console.log('[Loading] 环境上传成功:', result);

        // 存储分析结果供预览页使用（可以用 localStorage 或新的 store）
        localStorage.setItem('env_analysis', JSON.stringify({
          env_id: result.env_id,
          user_id: result.user_id,
          analysis: result.analysis,
        }));

        // 清除拍摄数据
        clearCapture();

        setApiCompleted(true);
      } catch (err: any) {
        console.error('[Loading] 环境上传失败:', err);
        setApiError(err.message || '上传失败');
        // 即使失败也标记为完成，允许用户继续
        setApiCompleted(true);
      }
    };

    uploadEnvironment();
  }, [imageBlob, imageMimeType, orientationDegrees, clearCapture]);

  // 加载页2-4循环切换
  useEffect(() => {
    setLoadingStage('stage1');
    cycleCountRef.current = 0;

    // 先停留 2 秒进入 stage2
    const enterLoopTimer = setTimeout(() => {
      setLoadingStage('stage2');
    }, 2000);

    // 每3秒切换一次（stage2-4 循环）
    const switchStage = () => {
      setLoadingStage((prev) => {
        if (prev === 'stage1') return 'stage2';
        if (prev === 'stage2') return 'stage3';
        if (prev === 'stage3') return 'stage4';

        // stage4 -> stage2，完成一个循环
        cycleCountRef.current += 1;
        return 'stage2';
      });
    };

    timerRef.current = setInterval(switchStage, 3000);

    return () => {
      clearTimeout(enterLoopTimer);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // API 完成且至少循环一次后跳转
  useEffect(() => {
    if (apiCompleted && cycleCountRef.current >= 1) {
      // 清除定时器
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      // 跳转到预览页
      setTimeout(() => {
        navigate('/preview');
      }, 500);
    }
  }, [apiCompleted, navigate, loadingStage]);

  // 每次 stage 变化时检查是否可以跳转
  useEffect(() => {
    if (apiCompleted && cycleCountRef.current >= 1) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setTimeout(() => {
        navigate('/preview');
      }, 500);
    }
  }, [loadingStage, apiCompleted, navigate]);

  return (
    <div className={styles.container}>
      {/* 背景渐变 */}
      <div className={styles.backgroundGradient} />

      {/* 毛玻璃覆盖层 */}
      <div className={styles.glassOverlay} />

      {/* 加载页1：准备就绪 / 开始演算 */}
      {loadingStage === 'stage1' && (
        <>
          <div className={styles.progressPlaceholder} />
          <div className={styles.content}>
            <p className={styles.text}>
              {DSStrings.Loading.line1}
              {'\n\n'}
              {DSStrings.Loading.line2}
            </p>
          </div>
        </>
      )}

      {/* 加载页2：感知环境磁场 + 椭圆图标 */}
      {loadingStage === 'stage2' && (
        <>
          <div className={styles.ellipseContainer}>
            <img
              src="/ellipse.svg"
              alt="椭圆图标"
              className={styles.ellipseIcon}
            />
          </div>
          <div className={styles.contentStage2}>
            <p className={styles.textStage2}>{DSStrings.Loading.perceiving}</p>
          </div>
          <div className={styles.progressPlaceholder} />
        </>
      )}

      {/* 加载页3：深入解析数据 + 轮子图标 */}
      {loadingStage === 'stage3' && (
        <>
          <div className={styles.wheelContainer}>
            <img
              src="/wheel.svg"
              alt="轮子图标"
              className={styles.wheelIcon}
            />
          </div>
          <div className={styles.contentStage2}>
            <p className={styles.textStage2}>{DSStrings.Loading.analyzing}</p>
          </div>
          <div className={styles.progressPlaceholder} />
        </>
      )}

      {/* 加载页4：汇聚分析结果 + Vector 图标 */}
      {loadingStage === 'stage4' && (
        <>
          <div className={styles.vectorContainer}>
            <img
              src="/vector.svg"
              alt="Vector 图标"
              className={styles.vectorIcon}
            />
          </div>
          <div className={styles.contentStage2}>
            <p className={styles.textStage2}>{DSStrings.Loading.converging}</p>
          </div>
          <div className={styles.progressPlaceholder} />
        </>
      )}

      {/* 错误提示（如果有） */}
      {apiError && (
        <div className={styles.errorToast}>
          {apiError}
        </div>
      )}
    </div>
  );
}
