import { jest } from '@jest/globals';
import Plan from '../models/plan';
import { sendError, sendSuccess } from '../utils/customeResponse';
import controller from '../controller/planController';

jest.mock('../models/plan');
jest.mock('../utils/customeResponse');

describe('Plan Controller', () => {
  let req, res;

  beforeEach(() => {
    req = { body: {} };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('test_create_new_plan_success', async () => {
    req.body = {
      planName: 'Basic Plan',
      description: 'Basic subscription plan',
      services: ['service1'],
      planPrice: 10,
      planDuration: 30,
      discountPercentage: 5
    };

    Plan.findOne.mockResolvedValue(null);
    Plan.prototype.save.mockResolvedValue({ id: '123', ...req.body });

    await controller.createAndUpdatePlan(req, res);

    expect(Plan.findOne).toHaveBeenCalled();
    expect(Plan.prototype.save).toHaveBeenCalled();
    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Plan created successfully', expect.any(Object));
  });

  test('test_update_existing_plan_success', async () => {
    req.body = {
      planId: '123',
      planName: 'Updated Plan',
      description: 'Updated subscription plan',
      services: ['service1', 'service2'],
      planPrice: 20,
      planDuration: 60,
      discountPercentage: 10
    };

    Plan.findOne.mockResolvedValue(null);
    Plan.findByIdAndUpdate.mockResolvedValue({ id: '123', ...req.body });

    await controller.createAndUpdatePlan(req, res);

    expect(Plan.findOne).toHaveBeenCalled();
    expect(Plan.findByIdAndUpdate).toHaveBeenCalled();
    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Plan updated successfully', expect.any(Object));
  });

  test('test_create_plan_duplicate_name', async () => {
    req.body = {
      planName: 'Duplicate Plan',
      services: ['service1']
    };

    Plan.findOne.mockResolvedValue({ id: '123', planName: 'Duplicate Plan' });

    await controller.createAndUpdatePlan(req, res);

    expect(Plan.findOne).toHaveBeenCalled();
    expect(sendError).toHaveBeenCalledWith(res, 200, 'A plan with the same name already exists.');
  });

  test('test_missing_required_fields_error', async () => {
    req.body = {
      planName: '',
      services: []
    };

    await controller.createAndUpdatePlan(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 200, 'planName and at least one service are required.');
  });

  test('test_invalid_services_input', async () => {
    req.body = {
      planName: 'Invalid Services Plan',
      services: 'not-an-array'
    };

    await controller.createAndUpdatePlan(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 200, 'planName and at least one service are required.');
  });

  test('test_database_error_handling', async () => {
    req.body = {
      planName: 'Error Plan',
      services: ['service1']
    };

    Plan.findOne.mockRejectedValue(new Error('Database error'));

    await controller.createAndUpdatePlan(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 500, 'Failed to create or update plan', 'Database error');
  });
});