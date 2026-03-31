import { jest } from '@jest/globals';
import Questions from '../models/questions.js';
import controller from '../controller/controller.js';

describe('listQuestions', () => {
  let req, res;

  beforeEach(() => {
    req = {
      query: {}
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    jest.clearAllMocks();
  });

  test('testFetchQuestionsWithPagination', async () => {
    req.query = { limit: 10, page: 1 };
    const mockQuestions = [{ question: 'Sample Question 1' }, { question: 'Sample Question 2' }];
    Questions.find = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue(mockQuestions)
    });
    Questions.countDocuments = jest.fn().mockResolvedValue(20);

    await controller.listQuestions(req, res);

    expect(Questions.find).toHaveBeenCalledWith({ isDeleted: false });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        totalPages: 2,
        currentPage: 1,
        totalRecords: 20,
        result: mockQuestions
      })
    }));
  });

  test('testFetchQuestionsFilteredByQuestionFor', async () => {
    req.query = { questionFor: 'student' };
    const mockQuestions = [{ question: 'Sample Question 1' }];
    Questions.find = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue(mockQuestions)
    });
    Questions.countDocuments = jest.fn().mockResolvedValue(1);

    await controller.listQuestions(req, res);

    expect(Questions.find).toHaveBeenCalledWith({ isDeleted: false, questionFor: 'student' });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        result: mockQuestions
      })
    }));
  });

  test('testFetchQuestionsFilteredBySearchText', async () => {
    req.query = { searchText: 'sample' };
    const mockQuestions = [{ question: 'Sample Question 1' }];
    Questions.find = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue(mockQuestions)
    });
    Questions.countDocuments = jest.fn().mockResolvedValue(1);

    await controller.listQuestions(req, res);

    expect(Questions.find).toHaveBeenCalledWith({ isDeleted: false, question: { $regex: 'sample', $options: 'i' } });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        result: mockQuestions
      })
    }));
  });

  test('testInvalidLimitAndPageParameters', async () => {
    req.query = { limit: 'invalid', page: -1 };
    Questions.find = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([])
    });
    Questions.countDocuments = jest.fn().mockResolvedValue(0);

    await controller.listQuestions(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        currentPage: -1,
        totalRecords: 0,
        result: []
      })
    }));
  });

  test('testDatabaseConnectionFailure', async () => {
    req.query = { limit: 10, page: 1 };
    Questions.find = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockRejectedValue(new Error('Database connection failed'))
    });

    await controller.listQuestions(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: 'failed to get list'
    }));
  });

  test('testEmptyResultSet', async () => {
    req.query = { limit: 10, page: 1 };
    Questions.find = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([])
    });
    Questions.countDocuments = jest.fn().mockResolvedValue(0);

    await controller.listQuestions(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        totalPages: 0,
        currentPage: 1,
        totalRecords: 0,
        result: []
      })
    }));
  });
});