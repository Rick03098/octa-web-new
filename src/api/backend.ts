// [INPUT] api/client中的api实例, 后端API响应
// [OUTPUT] 后端API的类型安全接口
// [POS] 后端API适配层，封装实际后端API调用

import { api } from './client';

// ============ 后端API响应类型 ============

/** 后端通用响应格式 */
interface BackendResponse<T> {
  code: number | string;
  message: string;
  data: T | null;
}

/** 创建用户响应 */
interface CreateUserResponse {
  user_id: string;
  user_key: string;
  created_at: string;
}

/** 设置出生信息响应 */
interface SetBirthResponse {
  birth_id: string;
}

/** 获取出生信息响应 */
interface GetBirthResponse {
  birth_date: string;
  birth_time: string;
  birth_place: string;
  report_id: string | null;
}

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
  abbr_prompt: string;
  full_report: string;
  summary: string;
  report_path: string;
  completed_at: string | null;
}

/** 上传环境图片响应 */
interface UploadEnvironmentPhotoResponse {
  env_id: string;
  photo_path: string;
}

/** 更新环境方向响应 */
interface UpdateEnvironmentDirectionResponse {
  env_id: string;
}

/** 8方向类型 */
export type Direction = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

// ============ 后端API函数 ============

export const backendApi = {
  /**
   * 创建用户
   * POST /api/v1/users/create
   */
  createUser: async (): Promise<CreateUserResponse> => {
    const response = await api.post<BackendResponse<CreateUserResponse>>(
      '/api/v1/users/create',
      {}
    );
    if (response.code !== 0) {
      throw new Error(response.message || '创建用户失败');
    }
    return response.data!;
  },

  /**
   * 设置出生信息
   * POST /api/v1/birth/set
   */
  setBirthInfo: async (data: {
    user_id: string;
    birth_date: string; // YYYY-MM-DD
    birth_time: string; // HH:mm
    birth_place: string;
  }): Promise<SetBirthResponse> => {
    const response = await api.post<BackendResponse<SetBirthResponse>>(
      '/api/v1/birth/set',
      data
    );
    if (response.code !== 0) {
      throw new Error(response.message || '设置出生信息失败');
    }
    return response.data!;
  },

  /**
   * 获取出生信息
   * GET /api/v1/birth/get
   */
  getBirthInfo: async (birthId: string): Promise<GetBirthResponse> => {
    const response = await api.get<BackendResponse<GetBirthResponse>>(
      '/api/v1/birth/get',
      { params: { birth_id: birthId } }
    );
    if (response.code !== 0) {
      throw new Error(response.message || '获取出生信息失败');
    }
    return response.data!;
  },

  /**
   * 生成报告
   * POST /api/v1/reports/generate
   */
  generateReport: async (data: {
    unique_id: string; // birth_id
    type: string; // 'basic' | 'detailed' 等
  }): Promise<GenerateReportResponse> => {
    const response = await api.post<BackendResponse<GenerateReportResponse>>(
      '/api/v1/reports/generate',
      data
    );
    if (response.code !== 0) {
      throw new Error(response.message || '生成报告失败');
    }
    return response.data!;
  },

  /**
   * 获取报告
   * GET /api/v1/reports/get
   */
  getReport: async (reportId: string): Promise<GetReportResponse> => {
    const response = await api.get<BackendResponse<GetReportResponse>>(
      '/api/v1/reports/get',
      { params: { report_id: reportId } }
    );
    if (response.code !== 0) {
      throw new Error(response.message || '获取报告失败');
    }
    return response.data!;
  },

  /**
   * 完整流程：创建用户 -> 设置出生信息 -> 生成报告 -> 获取报告
   */
  createProfileAndGetReport: async (data: {
    birth_date: string; // YYYY-MM-DD
    birth_time: string; // HH:mm
    birth_place: string;
    report_type?: string;
  }): Promise<{
    user_id: string;
    birth_id: string;
    report: GetReportResponse;
  }> => {
    // 1. 创建用户
    const user = await backendApi.createUser();
    console.log('[Backend] Created user:', user.user_id);

    // 2. 设置出生信息
    const birth = await backendApi.setBirthInfo({
      user_id: user.user_id,
      birth_date: data.birth_date,
      birth_time: data.birth_time,
      birth_place: data.birth_place,
    });
    console.log('[Backend] Set birth info:', birth.birth_id);

    // 3. 生成报告
    const reportGen = await backendApi.generateReport({
      unique_id: birth.birth_id,
      type: data.report_type || 'basic',
    });
    console.log('[Backend] Generated report:', reportGen.report_id);

    // 4. 获取报告内容
    const report = await backendApi.getReport(reportGen.report_id);
    console.log('[Backend] Got report:', report.status);

    return {
      user_id: user.user_id,
      birth_id: birth.birth_id,
      report,
    };
  },

  /**
   * 上传环境图片
   * POST /api/v1/environment/upload
   */
  uploadEnvironmentPhoto: async (data: {
    user_id: string;
    photo: Blob;
  }): Promise<UploadEnvironmentPhotoResponse> => {
    const formData = new FormData();
    formData.append('user_id', data.user_id);
    formData.append('photo', data.photo, 'environment.jpg');

    const response = await api.post<BackendResponse<UploadEnvironmentPhotoResponse>>(
      '/api/v1/environment/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    if (response.code !== 0) {
      throw new Error(response.message || '上传环境图片失败');
    }
    return response.data!;
  },

  /**
   * 更新环境方向
   * POST /api/v1/environment/direction
   */
  updateEnvironmentDirection: async (data: {
    env_id: string;
    direction: Direction;
  }): Promise<UpdateEnvironmentDirectionResponse> => {
    const response = await api.post<BackendResponse<UpdateEnvironmentDirectionResponse>>(
      '/api/v1/environment/direction',
      data
    );
    if (response.code !== 0) {
      throw new Error(response.message || '更新环境方向失败');
    }
    return response.data!;
  },
};

export default backendApi;
