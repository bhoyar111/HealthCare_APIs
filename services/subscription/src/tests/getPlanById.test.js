import { jest } from '@jest/globals';
import controller from '../controller/planController';
import Plan from '../models/plan.js';
import { sendSuccess, sendError } from '../utils/customeResponse.js';

jest.mock('../models/plan.js');
jest.mock('../utils/customeResponse.js');

describe('getPlanByID', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('testFetchPlanDetailsWithValidID', async () => {
    const req = { query: { id: 'validPlanId' } };
    const res = {};
    const planDetails = { id: 'validPlanId', name: 'Test Plan' };

    Plan.findById.mockResolvedValue(planDetails);
    sendSuccess.mockReturnValue('success response');

    const result = await controller.getPlanByID(req, res);

    expect(Plan.findById).toHaveBeenCalledWith('validPlanId');
    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Plan details fetched successfully', planDetails);
    expect(result).toBe('success response');
  });

  test('testSuccessMessageOnFetch', async () => {
    const req = { query: { id: 'validPlanId' } };
    const res = {};
    const planDetails = { id: 'validPlanId', name: 'Test Plan' };

    Plan.findById.mockResolvedValue(planDetails);
    sendSuccess.mockReturnValue('success response');

    const result = await controller.getPlanByID(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Plan details fetched successfully', planDetails);
    expect(result).toBe('success response');
  });

  test('testMissingPlanID', async () => {
    const req = { query: {} };
    const res = {};

    Plan.findById.mockResolvedValue(null);
    sendError.mockReturnValue('error response');

    const result = await controller.getPlanByID(req, res);

    expect(Plan.findById).not.toHaveBeenCalled();
    expect(sendError).toHaveBeenCalledWith(res, 400, 'Plan ID is required');
    expect(result).toBe('error response');
  });
});