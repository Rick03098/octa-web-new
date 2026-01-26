// [INPUT] api/client中的api实例, 后端API响应
// [OUTPUT] 后端API的类型安全接口
// [POS] 后端API适配层，封装实际后端API调用

import { api } from './client';
import apiClient from './client';

// ============ 通用类型 ============

/** 后端通用响应格式 */
interface BackendResponse<T> {
  code: number | string;
  message: string;
  data: T | null;
}

/** 方向枚举 */
export type Direction = 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';

// ============ 用户相关类型 ============

/** 创建用户响应 */
interface CreateUserResponse {
  user_id: string;
  user_key: string;
  created_at: string;
}

// ============ 命理相关类型 ============

/** 设置出生信息响应 */
interface SetBirthResponse {
  birth_id: string;
  analysis: string;  // 单段文字，前端按句号拆分到四页
}

/** 获取出生信息响应 */
interface GetBirthResponse {
  birth_date: string;
  birth_time: string;
  birth_place: string;
  report_id: string | null;
}

// ============ 环境相关类型 ============

/** 上传环境图片响应 */
interface UploadEnvironmentResponse {
  env_id: string;
  user_id: string;
  photo_path: string;
  direction: string;
  analysis: string;
  created_at: string;
}

/** 获取环境信息响应 */
interface GetEnvironmentResponse {
  env_id: string;
  direction: string;
  report_id: string | null;
}

// ============ 报告相关类型 ============

/** 生成报告响应 */
interface GenerateReportResponse {
  report_id: string;
}

/** 获取报告响应 */
interface GetReportResponse {
  report_id: string;
  report_type: string;
  target_id: string;
  status: 'pending' | 'processing' | 'done' | 'failed';
  created_at: string;
  abbr_prompt?: string;
  full_report?: string;
  summary?: string;
  report_path?: string;
  completed_at?: string | null;
  error_message?: string;
}

// ============ 后端API函数 ============

export const backendApi = {
  // -------- 用户相关 --------

  /**
   * 创建用户
   * POST /api/v1/users/create/
   */
  createUser: async (): Promise<CreateUserResponse> => {
    const response = await api.post<BackendResponse<CreateUserResponse>>(
      '/api/v1/users/create/',
      {}
    );
    if (response.code !== 0) {
      throw new Error(response.message || '创建用户失败');
    }
    return response.data!;
  },

  // -------- 命理相关 --------

  /**
   * 设置出生信息（返回结构化命理分析）
   * POST /api/v1/birth/set/
   */
  setBirthInfo: async (data: {
    user_id: string;
    birth_date: string;
    birth_time: string;
    birth_place: string;
  }): Promise<SetBirthResponse> => {
    const response = await api.post<BackendResponse<SetBirthResponse>>(
      '/api/v1/birth/set/',
      data
    );
    if (response.code !== 0) {
      throw new Error(response.message || '设置出生信息失败');
    }
    return response.data!;
  },

  /**
   * 获取出生信息
   * GET /api/v1/birth/get/
   */
  getBirthInfo: async (birthId: string): Promise<GetBirthResponse> => {
    const response = await api.get<BackendResponse<GetBirthResponse>>(
      '/api/v1/birth/get/',
      { params: { birth_id: birthId } }
    );
    if (response.code !== 0) {
      throw new Error(response.message || '获取出生信息失败');
    }
    return response.data!;
  },

  // -------- 环境相关 --------

  /**
   * 上传环境图片
   * POST /api/v1/environment/upload/
   * 支持文件上传或图片 URL
   */
  uploadEnvironment: async (data: {
    user_id?: string;
    direction?: Direction;
    photo?: File;
    photo_path?: string;
  }): Promise<UploadEnvironmentResponse> => {
    // 文件上传使用 FormData
    if (data.photo) {
      const formData = new FormData();
      formData.append('photo', data.photo);
      if (data.user_id) formData.append('user_id', data.user_id);
      if (data.direction) formData.append('direction', data.direction);

      const response = await apiClient.post<UploadEnvironmentResponse>(
        '/api/v1/environment/upload/',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      // 后端直接返回数据，不包裹在 {code, message, data} 中
      const resData = response as unknown as UploadEnvironmentResponse;
      if (!resData.env_id) {
        throw new Error('上传环境图片失败：无效响应');
      }
      return resData;
    }

    // URL 方式使用 JSON
    const response = await api.post<BackendResponse<UploadEnvironmentResponse>>(
      '/api/v1/environment/upload/',
      data
    );
    if (response.code !== 0) {
      throw new Error(response.message || '上传环境图片失败');
    }
    return response.data!;
  },

  /**
   * 获取环境信息
   * GET /api/v1/environment/get/
   */
  getEnvironment: async (envId: string): Promise<GetEnvironmentResponse> => {
    const response = await api.get<BackendResponse<GetEnvironmentResponse>>(
      '/api/v1/environment/get/',
      { params: { env_id: envId } }
    );
    if (response.code !== 0) {
      throw new Error(response.message || '获取环境信息失败');
    }
    return response.data!;
  },

  // -------- 报告相关 --------

  /**
   * 生成报告
   * POST /api/v1/reports/generate/
   */
  generateReport: async (data: {
    unique_id: string;
    type: 'environment' | 'birth';
  }): Promise<GenerateReportResponse> => {
    const response = await api.post<BackendResponse<GenerateReportResponse>>(
      '/api/v1/reports/generate/',
      data
    );
    if (response.code !== 0) {
      throw new Error(response.message || '生成报告失败');
    }
    return response.data!;
  },

  /**
   * 获取报告
   * GET /api/v1/reports/get/
   */
  getReport: async (reportId: string): Promise<GetReportResponse> => {
    const response = await api.get<BackendResponse<GetReportResponse>>(
      '/api/v1/reports/get/',
      { params: { report_id: reportId } }
    );
    if (response.code !== 0) {
      throw new Error(response.message || '获取报告失败');
    }
    return response.data!;
  },

  // -------- 组合流程 --------

  /**
   * 命理分析流程：创建用户 -> 设置出生信息 -> 返回分析结果
   */
  createProfileAndGetBirthAnalysis: async (data: {
    birth_date: string;
    birth_time: string;
    birth_place: string;
  }): Promise<{
    user_id: string;
    birth_id: string;
    analysis: string;
  }> => {
    // 1. 创建用户
    const user = await backendApi.createUser();
    console.log('[Backend] Created user:', user.user_id);

    // 2. 设置出生信息（直接返回分析结果）
    const birth = await backendApi.setBirthInfo({
      user_id: user.user_id,
      birth_date: data.birth_date,
      birth_time: data.birth_time,
      birth_place: data.birth_place,
    });
    console.log('[Backend] Set birth info:', birth.birth_id);

    return {
      user_id: user.user_id,
      birth_id: birth.birth_id,
      analysis: birth.analysis,
    };
  },

  /**
   * 环境分析流程：创建用户 -> 上传环境图片 -> 返回分析结果
   */
  uploadEnvironmentAndAnalyze: async (data: {
    direction: Direction;
    photo: File;
  }): Promise<{
    user_id: string;
    env_id: string;
    analysis: string;
  }> => {
    // 1. 创建用户
    const user = await backendApi.createUser();
    console.log('[Backend] Created user:', user.user_id);

    // 2. 上传环境图片（直接返回 VLM 分析结果）
    const env = await backendApi.uploadEnvironment({
      user_id: user.user_id,
      direction: data.direction,
      photo: data.photo,
    });
    console.log('[Backend] Uploaded environment:', env.env_id);

    return {
      user_id: user.user_id,
      env_id: env.env_id,
      analysis: env.analysis,
    };
  },
};

export default backendApi;
