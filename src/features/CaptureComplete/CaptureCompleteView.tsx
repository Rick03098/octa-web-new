// [INPUT] react-router-dom的useNavigate, constants中的DSStrings, 样式文件, captureStore, onboardingStore, backendApi
// [OUTPUT] CaptureCompleteView组件, 拍摄完成页面的UI, 上传图片到后端, 自动导航至方向获取页面
// [POS] 特征层的拍摄完成组件, 连接拍摄页面和方向获取页面, 提供感谢信息和过渡效果, 负责上传环境图片
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DSStrings } from '../../constants/strings';
import { useCaptureStore } from '../../stores/captureStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { backendApi } from '../../api/backend';
import styles from './CaptureCompleteView.module.css';

export function CaptureCompleteView() {
  const navigate = useNavigate();
  const { imageBlob, clearCapture } = useCaptureStore();
  const { setEnvId } = useOnboardingStore();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadStartedRef = useRef(false);

  // 上传图片并自动导航到方向获取页面
  useEffect(() => {
    // 防止重复上传
    if (uploadStartedRef.current) return;
    uploadStartedRef.current = true;

    const uploadAndNavigate = async () => {
      // 如果有拍摄的图片，上传到后端
      if (imageBlob) {
        try {
          console.log('[CaptureComplete] Uploading environment photo...');

          // 先创建用户（或者从 store 获取已有的 user_id）
          // 这里简化处理，每次创建新用户
          const user = await backendApi.createUser();
          console.log('[CaptureComplete] Created user:', user.user_id);

          // 上传环境图片
          const result = await backendApi.uploadEnvironmentPhoto({
            user_id: user.user_id,
            photo: imageBlob,
          });

          console.log('[CaptureComplete] Upload success, env_id:', result.env_id);

          // 保存 env_id 到 store
          setEnvId(result.env_id);

          // 清理拍摄数据
          clearCapture();

          // 导航到方向获取页面
          navigate('/orientation');
        } catch (error) {
          console.error('[CaptureComplete] Upload failed:', error);
          setUploadError(error instanceof Error ? error.message : '上传失败');

          // 即使上传失败，也在 3 秒后导航（让用户能看到错误提示）
          setTimeout(() => {
            navigate('/orientation');
          }, 3000);
        }
      } else {
        // 没有图片时，直接导航（兼容开发模式）
        console.log('[CaptureComplete] No image to upload, navigating directly');
        setTimeout(() => {
          navigate('/orientation');
        }, 2000);
      }
    };

    uploadAndNavigate();
  }, [imageBlob, setEnvId, clearCapture, navigate]);

  return (
    <div className={styles.container}>
      {/* 背景渐变 */}
      <div className={styles.backgroundGradient} />

      {/* 毛玻璃覆盖层 */}
      <div className={styles.glassOverlay} />

      {/* 文本内容 */}
      <div className={styles.content}>
        <p className={styles.text}>
          {uploadError ? (
            <>
              上传失败
              {'\n'}
              {'\n'}
              {uploadError}
            </>
          ) : (
            <>
              {DSStrings.CaptureComplete.title}
              {'\n'}
              {'\n'}
              {DSStrings.CaptureComplete.subtitle}
            </>
          )}
        </p>
      </div>
    </div>
  );
}

