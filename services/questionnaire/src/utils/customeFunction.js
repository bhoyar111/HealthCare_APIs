import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek.js";
import weekOfYear from "dayjs/plugin/weekOfYear.js";
dayjs.extend(isoWeek);
dayjs.extend(weekOfYear);

/**
 * Checks if a record exists in the database based on given fields.
 * @access private
 * @return json
 *
 */
export const recordExists = async (model, criteria) => {
  try {
    const exists = await model.exists(criteria);
    return !!exists;
  } catch (error) {
    throw error;
  }
};

/**
 * To create function to save data dynamically.
 * @access private
 * @return json
 *
 */
export const saveDetails = async (model, data) => {
  try {
    let addNewData = new model(data);
    let saveRecord = await addNewData.save();
    if (saveRecord) {
      return saveRecord;
    }
  } catch (error) {
    throw error;
  }
};

/**
 * Verify provided token with reset password parameters
 * @access private
 * @return json
 **/
export const verifyToken = async (token) => {
  let jwtKey = process.env.JWT_KEY || "local";
  return new Promise((resolve) => {
    jwt.verify(token, jwtKey, (err, decoded) => {
      if (err) {
        let errorMessage = "";
        if (err.name === "TokenExpiredError") {
          errorMessage = "Token expired";
        } else {
          errorMessage = "Invalid token";
        }
        return resolve({ error: errorMessage }); // Resolve with the error message
      }
      resolve({ user: decoded }); // Resolve with the user data if token is valid
    });
  });
};

/**
 * Generate hashed password.
 * @access public
 * @return json
 **/
export const getHashedPassword = async (password) => {
  try {
    const hashedPassword = await bcrypt.hashSync(password, 8);
    if (hashedPassword) {
      return hashedPassword;
    } else {
      return false;
    }
  } catch (error) {
    return error.message;
  }
};

/**
 * Get single document.
 * @access private
 * @return json
 *
 */
export const getSingleDocument = async (model, criteria) => {
  try {
    criteria.isDeleted = false;
    const document = await model.findOne(criteria).select("-password");
    if (document) {
      return document;
    }
    return null;
  } catch (error) {
    throw error;
  }
};

/**
 * Used to update data in the collection we provide model and data which need to be udpated
 * for user specific.
 * @access private
 * @return json
 */
export const updateDataById = async (model, data) => {
  try {
    const updatedData = await model.findByIdAndUpdate(data._id, data.jsonData, {
      new: true,
    });
    if (updatedData) {
      return updatedData;
    }
  } catch (error) {
    throw error;
  }
};
/**
 * To update data in the collection we provide model and data which need to be udpated
 * for details.
 * @access private
 * @return json
 */
export const updateDocument = async (
  model,
  filter,
  updateObject,
  options = { new: true }
) => {
  try {
    const result = await model
      .findOneAndUpdate(filter, updateObject, options)
      .exec();
    return result;
  } catch (error) {
    console.error("Error in updateDocument:", error);
    throw error;
  }
};

export const getSingleDataByQuery = async (model, query) => {
  try {
    return await model.findOne(query);
  } catch (error) {
    console.log("error", error);
    throw error;
  }
};

// Returns the start and end of a given date (YYYY-MM-DD)
export const getDayRange = (dateStr) => {
  return {
    start: dayjs(dateStr).startOf("day").format("YYYY-MM-DD"),
    end: dayjs(dateStr).endOf("day").format("YYYY-MM-DD"),
  };
};

// Returns the start and end of an ISO week 2025-W30
export const getWeekRange = (weekStr) => {
  const [yearStr, weekNumStr] = weekStr.split("-W");
  const year = parseInt(yearStr, 10);
  const week = parseInt(weekNumStr, 10);

  if (isNaN(year) || isNaN(week)) return null;

  const start = dayjs()
    .year(year)
    .isoWeek(week)
    .startOf("isoWeek")
    .format("YYYY-MM-DD");
  const end = dayjs()
    .year(year)
    .isoWeek(week)
    .endOf("isoWeek")
    .format("YYYY-MM-DD");
  return { start, end };
};

//  Returns the start and end of a month (YYYY-MM)
export const getMonthRange = (monthStr) => {
  return {
    start: dayjs(monthStr).startOf("month").format("YYYY-MM-DD"),
    end: dayjs(monthStr).endOf("month").format("YYYY-MM-DD"),
  };
};
