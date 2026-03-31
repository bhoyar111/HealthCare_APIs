import { jest } from '@jest/globals';
import LoginLogs from '../models/loginLogs.js';
import { saveDetails, updateDataById } from '../utils/customeFunction.js';
import { sendError, sendSuccess } from '../utils/customeResponse.js';

jest.mock('../models/loginLogs.js');
jest.mock('../utils/customeFunction.js');
jest.mock('../utils/customeResponse.js');

describe('logUserAction', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
  });

  it('should_create_login_log_when_action_is_login_and_no_logsId', async () => {
    req = {
      body: {
        user: {
          userId: 'user123',
          fullName: 'Test User',
          role: 'admin',
          email: 'test@example.com',
        },
        action: 'Login',
      },
      headers: { 'x-forwarded-for': '1.2.3.4' },
      connection: { remoteAddress: '5.6.7.8' },
    };
    const fakeSavedLog = { _id: 'logid1', ...req.body.user, action: 'Login', ipAddress: '1.2.3.4', loginAt: expect.any(Date) };
    saveDetails.mockResolvedValue(fakeSavedLog);
    sendSuccess.mockImplementation((res, code, msg, data) => res.json({ code, msg, data }));

    await logUserAction(req, res);

    expect(saveDetails).toHaveBeenCalledWith(LoginLogs, expect.objectContaining({
      userId: 'user123',
      action: 'Login',
      ipAddress: '1.2.3.4',
      loginAt: expect.any(Date),
    }));
    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Log created successfully', fakeSavedLog);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 200, msg: 'Log created successfully', data: fakeSavedLog }));
  });

  it('should_create_logout_log_when_action_is_logout_and_no_logsId', async () => {
    req = {
      body: {
        user: {
          userId: 'user456',
          fullName: 'Logout User',
          role: 'user',
          email: 'logout@example.com',
        },
        action: 'Logout',
      },
      headers: {},
      connection: { remoteAddress: '9.8.7.6' },
    };
    const fakeSavedLog = { _id: 'logid2', ...req.body.user, action: 'Logout', ipAddress: '9.8.7.6', logoutAt: expect.any(Date) };
    saveDetails.mockResolvedValue(fakeSavedLog);
    sendSuccess.mockImplementation((res, code, msg, data) => res.json({ code, msg, data }));

    await logUserAction(req, res);

    expect(saveDetails).toHaveBeenCalledWith(LoginLogs, expect.objectContaining({
      userId: 'user456',
      action: 'Logout',
      ipAddress: '9.8.7.6',
      logoutAt: expect.any(Date),
    }));
    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Log created successfully', fakeSavedLog);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 200, msg: 'Log created successfully', data: fakeSavedLog }));
  });

  it('should_update_existing_log_when_valid_logsId_provided', async () => {
    req = {
      body: {
        user: {
          userId: 'user789',
          fullName: 'Update User',
          role: 'editor',
          email: 'update@example.com',
        },
        action: 'Logout',
        logsId: 'existingLogId',
      },
      headers: { 'x-forwarded-for': '10.10.10.10' },
      connection: { remoteAddress: '11.11.11.11' },
    };
    const updatedLog = { _id: 'existingLogId', logoutAt: new Date(), ipAddress: '10.10.10.10' };
    updateDataById.mockResolvedValue(updatedLog);
    sendSuccess.mockImplementation((res, code, msg, data) => res.json({ code, msg, data }));

    await logUserAction(req, res);

    expect(updateDataById).toHaveBeenCalledWith(LoginLogs, expect.objectContaining({
      _id: 'existingLogId',
      jsonData: expect.objectContaining({
        logoutAt: expect.any(Date),
        ipAddress: '10.10.10.10',
      }),
    }));
    expect(sendSuccess).toHaveBeenCalledWith(res, 200, 'Log updated successfully', updatedLog);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 200, msg: 'Log updated successfully', data: updatedLog }));
  });

  it('should_return_error_when_logsId_does_not_exist', async () => {
    req = {
      body: {
        user: {
          userId: 'user000',
          fullName: 'No Log User',
          role: 'guest',
          email: 'nolog@example.com',
        },
        action: 'Logout',
        logsId: 'nonexistentLogId',
      },
      headers: {},
      connection: { remoteAddress: '12.12.12.12' },
    };
    updateDataById.mockResolvedValue(null);
    sendError.mockImplementation((res, code, msg) => res.json({ code, msg }));

    await logUserAction(req, res);

    expect(updateDataById).toHaveBeenCalledWith(LoginLogs, expect.objectContaining({
      _id: 'nonexistentLogId',
      jsonData: expect.any(Object),
    }));
    expect(sendError).toHaveBeenCalledWith(res, 200, 'Log not found for update');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 200, msg: 'Log not found for update' }));
  });

  it('should_handle_missing_or_malformed_user_data', async () => {
    req = {
      body: {
        // user is missing
        action: 'Login',
      },
      headers: {},
      connection: { remoteAddress: '13.13.13.13' },
    };
    const error = new TypeError('Cannot read properties of undefined (reading \'userId\')');
    saveDetails.mockImplementation(() => { throw error; });
    sendError.mockImplementation((res, code, err) => res.json({ code, message: err }));

    await logUserAction(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 500, error);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 500, message: error }));
  });

  it('should_handle_unexpected_errors_during_log_operations', async () => {
    req = {
      body: {
        user: {
          userId: 'user999',
          fullName: 'Error User',
          role: 'admin',
          email: 'error@example.com',
        },
        action: 'Login',
      },
      headers: {},
      connection: { remoteAddress: '14.14.14.14' },
    };
    const error = new Error('Unexpected DB error');
    saveDetails.mockRejectedValue(error);
    sendError.mockImplementation((res, code, err) => res.json({ code, message: err }));

    await logUserAction(req, res);

    expect(sendError).toHaveBeenCalledWith(res, 500, error);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 500, message: error }));
  });
});