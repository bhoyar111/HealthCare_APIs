import { jest } from '@jest/globals';
import PatientQuestionnaire from '../models/patientQuestionnaire.js';
import controller from '../controller/controller.js';
import { sendSuccess, sendError } from '../utils/customeResponse.js';

jest.mock('../models/patientQuestionnaire.js');
jest.mock('../utils/customeResponse.js');

describe('getPatientAssessment', () => {
  const req = {
    query: {
      page: 1,
      limit: 10,
      patientId: '123',
      fromDate: '2023-01-01',
      toDate: '2023-01-31',
    },
  };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('test_successful_retrieval_with_pagination_and_date_filters', async () => {
    PatientQuestionnaire.find.mockReturnValue({
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue([{ id: 'assessment1' }]),
        countDocuments: jest.fn().mockResolvedValue(1), // ✅ Fix
    });

    await controller.getPatientAssessment(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Records fetched successfully.', {
        totalPages: 1,
        currentPage: 1,
        totalRecords: 1,
        result: [{ id: 'assessment1' }],
    });
    });

  test('test_successful_retrieval_without_date_filters', async () =>  {
    const reqWithoutDates = {
        query: {
        page: 1,
        limit: 10,
        patientId: '123',
        },
    };

    const mockFind = {
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue([{ id: 'assessment2' }]),
    };

    // Mock PatientQuestionnaire.find to return chainable mock
    PatientQuestionnaire.find.mockReturnValueOnce(mockFind);

    // For countDocuments call (separate call to find)
    const mockCount = {
        countDocuments: jest.fn().mockResolvedValue(1),
    };
    PatientQuestionnaire.find.mockReturnValueOnce(mockCount);

    await controller.getPatientAssessment(reqWithoutDates, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Records fetched successfully.', {
        totalPages: 1,
        currentPage: 1,
        totalRecords: 1,
        result: [{ id: 'assessment2' }],
    });
  });


  test('test_successful_retrieval_with_default_pagination', async () => {
    const reqWithoutPagination = {
        query: {
        patientId: '123',
        },
    };

    // First find() call (for getting data)
    const mockFindForData = {
        limit: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue([{ id: 'assessment3' }]),
    };
    // Second find() call (for countDocuments)
    const mockFindForCount = {
        countDocuments: jest.fn().mockResolvedValue(1),
    };

    // Mock .find() calls in order
    PatientQuestionnaire.find
        .mockReturnValueOnce(mockFindForData)   // First call for data
        .mockReturnValueOnce(mockFindForCount); // Second call for count

    await controller.getPatientAssessment(reqWithoutPagination, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Records fetched successfully.', {
        totalPages: 1,
        currentPage: 1, // defaultPage = 1
        totalRecords: 1,
        result: [{ id: 'assessment3' }],
    });
 });


  test('test_invalid_date_format_handling', async () => {
    const reqWithInvalidDates = {
      query: {
        page: 1,
        limit: 10,
        patientId: '123',
        fromDate: 'invalid-date',
        toDate: 'invalid-date',
      },
    };

    await controller.getPatientAssessment(reqWithInvalidDates, res);

    expect(sendError).toHaveBeenCalledWith(res, 400, 'Invalid date format');
  });

  test('test_missing_patientId_handling', async () => {
    const reqWithoutPatientId = {
      query: {
        page: 1,
        limit: 10,
      },
    };

    await controller.getPatientAssessment(reqWithoutPatientId, res);

    expect(sendError).toHaveBeenCalledWith(res, 500, 'Internal server error', expect.any(Error));
  });

  test('test_database_connection_failure_handling', async () => {
    PatientQuestionnaire.find.mockImplementation(() => {
      throw new Error('Database connection failed');
    });

    await controller.getPatientAssessment(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 500, 'Internal server error', expect.any(Error));
  });
});