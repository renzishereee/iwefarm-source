import { ProductFeeOptions } from '../models/ProductFeeOptions.js';
import { Op } from 'sequelize';

const parsePositiveInt = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

const parsePositiveNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const parseNonNegativeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const parsePercent = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= 100 ? number : null;
};

const getRequestedInsurancePercent = (body = {}) => {
  const rawValue = body.price_percent ?? body.insurance_percent ?? body.percentage;
  if (rawValue === undefined || rawValue === null || rawValue === '') return undefined;
  return parsePercent(rawValue);
};

export const getAllFeeOptions = async (req, res) => {
  try {
    const { page = 1, limit = 20, age, fee_type, years, is_active } = req.query;
    const parsedPage = parsePositiveInt(page) || 1;
    const parsedLimit = Math.min(parsePositiveInt(limit) || 20, 100);
    const offset = (parsedPage - 1) * parsedLimit;

    const whereClause = {};
    
    if (age) whereClause.age = parsePositiveInt(age) || age;
    if (fee_type) whereClause.fee_type = fee_type;
    if (years) whereClause.years = parsePositiveInt(years) || years;
    if (is_active !== undefined) whereClause.is_active = is_active === 'true';

    const { count, rows } = await ProductFeeOptions.findAndCountAll({
      where: whereClause,
      limit: parsedLimit,
      offset,
      order: [['age', 'ASC'], ['fee_type', 'ASC'], ['years', 'ASC']]
    });

    const grouped = {};
    rows.forEach(opt => {
      const age = opt.age;
      if (!grouped[age]) grouped[age] = [];
      grouped[age].push(opt);
    });
    res.json({
      success: true,
      data: {
        fee_options_by_age: grouped,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit
        }
      }
    });
  } catch (error) {
    console.error('Get all fee options error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách fee options'
    });
  }
};

export const getFeeOptionById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID fee option không hợp lệ' });
    }
    const feeOption = await ProductFeeOptions.findByPk(id);

    if (!feeOption) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy fee option'
      });
    }

    res.json({
      success: true,
      data: feeOption
    });
  } catch (error) {
    console.error('Get fee option by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thông tin fee option'
    });
  }
};

export const getFeeOptionsByAge = async (req, res) => {
  try {
    const { age } = req.params;
    const { is_active = true } = req.query;
    const parsedAge = parsePositiveInt(age);

    if (parsedAge === null) {
      return res.status(400).json({
        success: false,
        message: 'age không hợp lệ'
      });
    }

    const whereClause = { age: parsedAge };
    if (is_active !== undefined) {
      whereClause.is_active = is_active === 'true';
    }

    const feeOptions = await ProductFeeOptions.findAll({
      where: whereClause,
      order: [['fee_type', 'ASC'], ['years', 'ASC']]
    });

    const groupedOptions = {
      care_fees: feeOptions.filter(opt => opt.fee_type === 'care'),
      insurance_fees: feeOptions.filter(opt => opt.fee_type === 'insurance')
    };

    res.json({
      success: true,
      data: {
        age: parsedAge,
        fee_options: groupedOptions
      }
    });
  } catch (error) {
    console.error('Get fee options by age error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy fee options theo tuổi'
    });
  }
};

export const createFeeOption = async (req, res) => {
  try {
    const { age, fee_type, years, price, discount_percent = 0, is_active = true } = req.body;
    const requestedInsurancePercent = getRequestedInsurancePercent(req.body);

    if (!age || !fee_type || !years) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin bắt buộc: age, fee_type, years'
      });
    }

    if (!['care', 'insurance'].includes(fee_type)) {
      return res.status(400).json({
        success: false,
        message: 'Loại phí phải là "care" hoặc "insurance"'
      });
    }

    const parsedAge = parsePositiveInt(age);
    const parsedYears = parsePositiveInt(years);
    const parsedPrice =
      price === undefined || price === null || price === ''
        ? fee_type === 'insurance' && requestedInsurancePercent !== undefined
          ? 0
          : null
        : parseNonNegativeNumber(price);
    const parsedDiscountPercent = parsePercent(discount_percent);

    if (parsedAge === null || parsedYears === null || parsedPrice === null) {
      return res.status(400).json({
        success: false,
        message: 'age, years và price phải là số hợp lệ'
      });
    }

    if (requestedInsurancePercent === null) {
      return res.status(400).json({
        success: false,
        message: 'Tỷ lệ bảo hiểm phải từ 0 đến 100'
      });
    }

    if (fee_type === 'insurance' && requestedInsurancePercent !== undefined && requestedInsurancePercent <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Tỷ lệ bảo hiểm phải lớn hơn 0'
      });
    }

    if (fee_type === 'care' && parsedPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Phí chăm sóc phải lớn hơn 0'
      });
    }

    if (fee_type === 'insurance' && requestedInsurancePercent === undefined && parsedPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Phí bảo hiểm phải có giá hoặc tỷ lệ phần trăm hợp lệ'
      });
    }

    if (parsedDiscountPercent === null) {
      return res.status(400).json({
        success: false,
        message: 'Tỷ lệ giảm giá phải từ 0 đến 100'
      });
    }

    const existingOption = await ProductFeeOptions.findOne({
      where: { age: parsedAge, fee_type, years: parsedYears }
    });

    if (existingOption) {
      return res.status(400).json({
        success: false,
        message: `Đã tồn tại loại phí với thông số tương tự`
      });
    }

    const feeOption = await ProductFeeOptions.create({
      age: parsedAge,
      fee_type,
      years: parsedYears,
      price: Math.round(parsedPrice),
      price_percent: fee_type === 'insurance' ? requestedInsurancePercent ?? null : null,
      discount_percent: parsedDiscountPercent,
      is_active
    });

    res.status(201).json({
      success: true,
      message: 'Tạo fee option thành công',
      data: feeOption
    });
  } catch (error) {
    console.error('Create fee option error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo fee option'
    });
  }
};

export const updateFeeOption = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID fee option không hợp lệ' });
    }
    const { age, fee_type, years, price, discount_percent, is_active } = req.body;
    const requestedInsurancePercent = getRequestedInsurancePercent(req.body);

    const feeOption = await ProductFeeOptions.findByPk(id);
    if (!feeOption) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy fee option'
      });
    }

    if (fee_type && !['care', 'insurance'].includes(fee_type)) {
      return res.status(400).json({
        success: false,
        message: 'fee_type phải là "care" hoặc "insurance"'
      });
    }

    const parsedAge = age !== undefined ? parsePositiveInt(age) : undefined;
    const parsedYears = years !== undefined ? parsePositiveInt(years) : undefined;
    const parsedPrice = price !== undefined ? parseNonNegativeNumber(price) : undefined;
    const parsedDiscountPercent =
      discount_percent !== undefined ? parsePercent(discount_percent) : undefined;

    if (parsedAge === null) {
      return res.status(400).json({
        success: false,
        message: 'age phải là số nguyên lớn hơn 0'
      });
    }

    if (parsedYears === null) {
      return res.status(400).json({
        success: false,
        message: 'years phải lớn hơn 0'
      });
    }

    if (parsedPrice === null) {
      return res.status(400).json({
        success: false,
        message: 'price phải lớn hơn hoặc bằng 0'
      });
    }

    if (requestedInsurancePercent === null) {
      return res.status(400).json({
        success: false,
        message: 'Tỷ lệ bảo hiểm phải từ 0 đến 100'
      });
    }

    if ((fee_type ?? feeOption.fee_type) === 'insurance' && requestedInsurancePercent !== undefined && requestedInsurancePercent <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Tỷ lệ bảo hiểm phải lớn hơn 0'
      });
    }

    if (parsedDiscountPercent === null) {
      return res.status(400).json({
        success: false,
        message: 'discount_percent phải từ 0 đến 100'
      });
    }

    if (age || fee_type || years) {
      const newAge = parsedAge !== undefined ? parsedAge : feeOption.age;
      const newFeeType = fee_type || feeOption.fee_type;
      const newYears = parsedYears !== undefined ? parsedYears : feeOption.years;

      const existingOption = await ProductFeeOptions.findOne({
        where: { 
          age: newAge, 
          fee_type: newFeeType, 
          years: newYears,
          id: { [Op.ne]: id }
        }
      });

      if (existingOption) {
        return res.status(400).json({
          success: false,
          message: `Đã tồn tại fee option khác cho age=${newAge}, fee_type=${newFeeType}, years=${newYears}`
        });
      }
    }

    const updateData = {};
    const nextFeeType = fee_type ?? feeOption.fee_type;
    const nextPrice = parsedPrice !== undefined ? parsedPrice : Number(feeOption.price || 0);
    const nextInsurancePercent =
      requestedInsurancePercent !== undefined
        ? requestedInsurancePercent
        : feeOption.price_percent !== undefined && feeOption.price_percent !== null
          ? Number(feeOption.price_percent)
          : undefined;

    if (nextFeeType === 'care' && nextPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Phí chăm sóc phải lớn hơn 0'
      });
    }

    if (nextFeeType === 'insurance' && nextInsurancePercent === undefined && nextPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Phí bảo hiểm phải có giá hoặc tỷ lệ phần trăm hợp lệ'
      });
    }

    if (parsedAge !== undefined) updateData.age = parsedAge;
    if (fee_type !== undefined) updateData.fee_type = fee_type;
    if (parsedYears !== undefined) updateData.years = parsedYears;
    if (parsedPrice !== undefined) updateData.price = parsedPrice;
    if (requestedInsurancePercent !== undefined || nextFeeType !== 'insurance') {
      updateData.price_percent = nextFeeType === 'insurance' ? (requestedInsurancePercent ?? null) : null;
    }
    if (parsedDiscountPercent !== undefined) updateData.discount_percent = parsedDiscountPercent;
    if (is_active !== undefined) updateData.is_active = is_active;
    updateData.updated_at = new Date();

    await feeOption.update(updateData);

    res.json({
      success: true,
      message: 'Cập nhật fee option thành công',
      data: feeOption
    });
  } catch (error) {
    console.error('Update fee option error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi cập nhật fee option'
    });
  }
};

export const deleteFeeOption = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID fee option không hợp lệ' });
    }

    const feeOption = await ProductFeeOptions.findByPk(id);
    if (!feeOption) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy fee option'
      });
    }

    await feeOption.destroy();

    res.json({
      success: true,
      message: 'Xóa fee option thành công'
    });
  } catch (error) {
    console.error('Delete fee option error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi xóa fee option'
    });
  }
};

export const bulkCreateFeeOptions = async (req, res) => {
  try {
    const { fee_options } = req.body;

    if (!Array.isArray(fee_options) || fee_options.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'fee_options phải là mảng và không được rỗng'
      });
    }

    for (const option of fee_options) {
      const { age, fee_type, years, price } = option;
      
      if (!age || !fee_type || !years || !price) {
        return res.status(400).json({
          success: false,
          message: 'Mỗi fee option phải có đầy đủ: age, fee_type, years, price'
        });
      }

      if (!['care', 'insurance'].includes(fee_type)) {
        return res.status(400).json({
          success: false,
          message: 'fee_type phải là "care" hoặc "insurance"'
        });
      }
    }

    const createdOptions = await ProductFeeOptions.bulkCreate(fee_options, {
      ignoreDuplicates: true,
      validate: true
    });

    res.status(201).json({
      success: true,
      message: `Tạo thành công ${createdOptions.length} fee options`,
      data: createdOptions
    });
  } catch (error) {
    console.error('Bulk create fee options error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo hàng loạt fee options'
    });
  }
};

export const toggleActiveStatus = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'ID fee option không hợp lệ' });
    }

    const feeOption = await ProductFeeOptions.findByPk(id);
    if (!feeOption) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy fee option'
      });
    }

    await feeOption.update({
      is_active: !feeOption.is_active,
      updated_at: new Date()
    });

    res.json({
      success: true,
      message: `${feeOption.is_active ? 'Kích hoạt' : 'Vô hiệu hóa'} fee option thành công`,
      data: feeOption
    });
  } catch (error) {
    console.error('Toggle active status error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi thay đổi trạng thái fee option'
    });
  }
};
