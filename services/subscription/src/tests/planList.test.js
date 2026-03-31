import { jest } from '@jest/globals';
import controller from '../controller/planController';
import Plan from '../models/plan.js';
import { sendSuccess, sendError } from '../utils/customeResponse.js';

jest.mock('../models/plan.js');
jest.mock('../utils/customeResponse.js');

describe('Plan Controller - planList', () => {
  let req, res;

  beforeEach(() => {
    req = {
      query: {}
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
  });

   beforeEach(() => {
    jest.clearAllMocks();
   });

  test('test_fetch_plans_with_pagination', async () => {
    req.query = { limit: '10', page: '1' };

    const mockFind = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([
        { planName: 'Plan A' },
        { planName: 'Plan B' },
        ]),
    };

    Plan.find.mockReturnValue(mockFind);
    Plan.countDocuments.mockResolvedValue(20);

    await controller.planList(req, res);

    expect(Plan.find).toHaveBeenCalledWith({ isDeleted: false });
    expect(sendSuccess).toHaveBeenCalledWith(
        res,
        200,
        'Successfully fetched list',
        expect.objectContaining({
        totalPages: 2,
        currentPage: 1,
        totalRecords: 20,
        result: [
            { planName: 'Plan A' },
            { planName: 'Plan B' },
        ],
        })
    );
  });

  test('test_fetch_activated_plans', async () => {
    const req = {
        query: {
        isActivated: 'true',
        page: '1',
        limit: '10'
        }
    };
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
    };

    const plans = [{ planName: 'Plan A', isActivated: true }];

    // 👇 Chainable mock for Mongoose Query
    Plan.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(plans)
    });

    Plan.countDocuments.mockResolvedValue(1);

    await controller.planList(req, res);

    expect(Plan.find).toHaveBeenCalledWith(expect.objectContaining({
        isDeleted: false,
        isActivated: 'true'
    }));

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Successfully fetched list', {
        totalPages: 1,
        currentPage: 1,
        totalRecords: 1,
        result: plans
    });
    });


  test('test_invalid_limit_parameter', async () => {
    req.query = { limit: 'invalid', page: '1' };

    const mockQueryChain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([]),
    };

    Plan.find.mockReturnValue(mockQueryChain);
    Plan.countDocuments.mockResolvedValue(0);

    await controller.planList(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Successfully fetched list', expect.objectContaining({
        totalPages: NaN,
        currentPage: 1,
        totalRecords: 0,
        result: []
    }));
    });

  test('test_missing_page_parameter', async () => {
    req.query = { limit: '10' };

    // Mock the chainable Mongoose query
    const mockQueryChain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([]), // This is the final resolved result
    };

    // Mock Plan model methods
    Plan.find.mockReturnValue(mockQueryChain);
    Plan.countDocuments.mockResolvedValue(0);

    await controller.planList(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(
        res,
        200,
        'Successfully fetched list',
        expect.objectContaining({
        totalPages: 0,
        currentPage: NaN, // because page is missing
        totalRecords: 0,
        result: [],
        })
    );
    });


  test('test_database_connection_failure', async () => {
    req.query = { limit: '10', page: '1' };

    // Mock a chainable query object that throws on .exec()
    const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockRejectedValue(new Error('Database connection failed')),
    };

    Plan.find.mockReturnValue(mockQuery);

    await controller.planList(req, res);

    expect(sendError).toHaveBeenCalledWith(
        res,
        500,
        'Failed to get list',
        'Database connection failed'
    );
    });

});