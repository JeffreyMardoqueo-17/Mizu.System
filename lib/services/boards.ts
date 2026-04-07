import { apiClient } from "../api/client";
import type {
  AddBoardMemberRequestDto,
  BoardDetailDto,
  BoardHistoryItemDto,
  BoardListItemDto,
  CreateBoardRequestDto,
  UpdateBoardRequestDto,
} from "../types/boards";

class BoardsService {
  async list(): Promise<BoardListItemDto[]> {
    return apiClient.get<BoardListItemDto[]>("/boards");
  }

  async getById(boardId: string): Promise<BoardDetailDto> {
    return apiClient.get<BoardDetailDto>(`/boards/${boardId}`);
  }

  async create(data: CreateBoardRequestDto): Promise<BoardDetailDto> {
    return apiClient.post<BoardDetailDto>("/boards", data);
  }

  async update(boardId: string, data: UpdateBoardRequestDto): Promise<BoardDetailDto> {
    return apiClient.put<BoardDetailDto>(`/boards/${boardId}`, data);
  }

  async addMember(boardId: string, data: AddBoardMemberRequestDto): Promise<BoardDetailDto> {
    return apiClient.post<BoardDetailDto>(`/boards/${boardId}/members`, data);
  }

  async activate(boardId: string): Promise<{ boardId: string; estado: string; fechaTransicion: string }> {
    return apiClient.post<{ boardId: string; estado: string; fechaTransicion: string }>(`/boards/${boardId}/activate`);
  }

  async history(boardId: string): Promise<BoardHistoryItemDto[]> {
    return apiClient.get<BoardHistoryItemDto[]>(`/boards/${boardId}/history`);
  }
}

export const boardsService = new BoardsService();
