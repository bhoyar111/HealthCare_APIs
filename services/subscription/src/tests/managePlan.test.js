import { jest } from '@jest/globals';
import controller from '../controller/planController';
import Plan from '../models/plan.js';
import { sendSuccess, sendError } from '../utils/customeResponse.js';

jest.mock('../models/plan.js');
jest.mock('../utils/customeResponse.js');

describe('managePlan', () => {
  let req, res;

  beforeEach(() => {
    req = { body: {} };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  });

  test('testPlanStatusUpdateSuccess', async () => {
    req.body = { planId: '123', action_name: 'isActive', action_value: true };
    Plan.findOneAndUpdate.mockResolvedValue(true);

    await controller.managePlan(req, res);

    expect(Plan.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: '123' },
      { $set: { isActive: true } }
    );
    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Plan status updated successfully'
    );
  });

  test('testPlanDeletionSuccess', async () => {
    req.body = { planId: '123', action_name: 'isDeleted', action_value: true };
    Plan.findOneAndUpdate.mockResolvedValue(true);

    await controller.managePlan(req, res);

    expect(Plan.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: '123' },
      { $set: { isDeleted: true } }
    );
    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Plan deleted successfully'
    );
  });

  test('testSuccessResponseMessage', async () => {
    req.body = { planId: '123', action_name: 'isActive', action_value: true };
    Plan.findOneAndUpdate.mockResolvedValue(true);

    await controller.managePlan(req, res);

    expect(sendSuccess).toHaveBeenCalledWith(
      res,
      200,
      'Plan status updated successfully'
    );
  });

  test('testMissingPlanId', async () => {
    req.body = { action_name: 'isActive', action_value: true };

    await controller.managePlan(req, res);

    expect(sendError).toHaveBeenCalledWith(
      res,
      400,
      'planId is required',
    );
  });


  test('testDatabaseUpdateFailure', async () => {
    req.body = { planId: '123', action_name: 'isActive', action_value: true };
    Plan.findOneAndUpdate.mockRejectedValue(new Error('Database error'));

    await controller.managePlan(req, res);

    expect(sendError).toHaveBeenCalledWith(
      res,
      500,
      'failed to update status',
      'Database error'
    );
  });
});