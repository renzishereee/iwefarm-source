import { Cell, Product, User, Beds, Garden, ProductService } from "../models/index.js";
import { Op } from "sequelize";

const parsePositiveInt = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

export const CellController = {
  async getCellsWithProducts(req, res) {
    try {
      const { garden_id, bed_id } = req.query;
      const gardenId = parsePositiveInt(garden_id);
      const bedId = parsePositiveInt(bed_id);

      if (gardenId === null || bedId === null) {
        return res.status(400).json({ 
          error: "garden_id and bed_id must be positive integers" 
        });
      }

      const cells = await Cell.findAll({
        where: { bed_id: bedId },
        order: [['number', 'ASC']]
      });

      const bed = await Beds.findOne({
        where: { id: bedId, garden_id: gardenId },
        include: [{
          model: Garden,
        }]
      });

      if (!bed) {
        return res.status(404).json({ 
          error: "Bed not found in the specified garden" 
        });
      }

      const cellsWithInfo = await Promise.all(cells.map(async (cell) => {
        const product = await Product.findOne({
          where: { 
            cell_id: cell.id,
            bed_id: bedId,
            garden_id: gardenId
          }
        });

        const currentUserId = req.user?.id;
        const canSeeOwnerPhone = req.user?.role === 'admin' || req.user?.role === 'provider';

        let productInfo = null;
        let ownerInfo = null;

        if (product) {
          const owner = await User.findByPk(product.user_id, {
            attributes: ['id', 'full_name', 'avatar_url', 'phone', 'email']
          });

          const activeService = await ProductService.findOne({
            where: { product_id: product.id, status: { [Op.in]: ['active', 'extended'] } },
            order: [['end_date', 'ASC']],
            attributes: ['end_date', 'service_type'],
          });

          productInfo = {
            id: product.id,
            name: product.name,
            code: product.code,
            age: product.age,
            status: product.status,
            birth_date: product.birth_date,
            camera_url: product.camera_url,
            images: product.images,
            user_id: product.user_id,
            consignor_name: owner ? owner.full_name : null,
            care_renewal_date: activeService ? activeService.end_date : null,
          };

          ownerInfo = owner ? {
            id: owner.id,
            name: owner.full_name,
            avatar: owner.avatar_url,
            phone: (canSeeOwnerPhone || owner.id === currentUserId) ? owner.phone : null,
            email: owner.email
          } : null;
        }

        const isMyProduct = product && product.user_id === currentUserId;

        return {
          cell_id: cell.id,
          cell_number: cell.number,
          bed_id: cell.bed_id,
          has_product: !!product,
          is_my_product: isMyProduct,
          product: productInfo,
          owner: ownerInfo
        };
      }));

      res.json({
        garden_id: gardenId,
        bed_id: bedId,
        bed_name: bed.name,
        column: bed.column,
        garden_name: bed.garden?.name,
        total_cells: cells.length,
        cells: cellsWithInfo
      });
    } catch (err) {
      console.error('Error in getCellsWithProducts:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async getAll(req, res) {
    try {
      const cells = await Cell.findAll();
      const cellsWithProducts = await Promise.all(cells.map(async (cell) => {
        const products = await Product.findAll({ where: { cell_id: cell.id } });
        return {
          ...cell.toJSON(),
          products,
        };
      }));
      res.json(cellsWithProducts);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async getById(req, res) {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) return res.status(400).json({ error: "Invalid cell id" });

      const cell = await Cell.findByPk(id);
      if (!cell) return res.status(404).json({ error: "Cell not found" });
      res.json(cell);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async create(req, res) {
    try {
      const bedId = parsePositiveInt(req.body.bed_id);
      const number = parsePositiveInt(req.body.number);
      if (bedId === null || number === null) {
        return res.status(400).json({ error: "Invalid bed_id or number" });
      }

      const cellExists = await Cell.findOne({
        where: { bed_id: bedId, number },
      });
      if (cellExists) {
        return res
          .status(400)
          .json({ error: "Cell number already exists in this bed" });
      }
      const cell = await Cell.create({ bed_id: bedId, number });
      res.status(201).json(cell);
    } catch (err) {
      res.status(400).json({ error: 'Internal server error' });
    }
  },

  async createMultipleCells(req, res) {
    try {
      const { bed_id, count } = req.body;
      const bedId = parsePositiveInt(bed_id);
      const cellCount = parsePositiveInt(count);

      if (bedId === null || cellCount === null) {
        return res.status(400).json({ error: "Invalid bed_id or count" });
      }

      const existingCells = await Cell.findAll({
        where: { bed_id: bedId },
        attributes: ["number"],
      });

      const existingNumbers = new Set(existingCells.map((cell) => cell.number));

      let maxNumber = 0;
      if (existingNumbers.size > 0) {
        maxNumber = Math.max(...existingNumbers);
      }

      const cellsToCreate = [];
      for (let i = 1; i <= cellCount; i++) {
        const nextNumber = maxNumber + i;
        cellsToCreate.push({
          bed_id: bedId,
          number: nextNumber,
        });
      }

      const createdCells = await Cell.bulkCreate(cellsToCreate);

      res.status(201).json({
        message: `${createdCells.length} cells created`,
        cells: createdCells,
      });
    } catch (err) {
      res.status(400).json({ error: 'Internal server error' });
    }
  },

  async update(req, res) {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) return res.status(400).json({ error: "Invalid cell id" });

      const cell = await Cell.findByPk(id);
      if (!cell) return res.status(404).json({ error: "Cell not found" });

      const updateData = {};
      if (req.body.bed_id !== undefined) {
        const bedId = parsePositiveInt(req.body.bed_id);
        if (bedId === null) return res.status(400).json({ error: "Invalid bed_id" });
        updateData.bed_id = bedId;
      }
      if (req.body.number !== undefined) {
        const number = parsePositiveInt(req.body.number);
        if (number === null) return res.status(400).json({ error: "Invalid number" });
        updateData.number = number;
      }

      if (updateData.bed_id !== undefined || updateData.number !== undefined) {
        const nextBedId = updateData.bed_id ?? cell.bed_id;
        const nextNumber = updateData.number ?? cell.number;
        const duplicate = await Cell.findOne({
          where: { bed_id: nextBedId, number: nextNumber },
        });
        if (duplicate && duplicate.id !== cell.id) {
          return res.status(400).json({ error: "Cell number already exists in this bed" });
        }
      }

      await cell.update(updateData);
      res.json(cell);
    } catch (err) {
      res.status(400).json({ error: 'Internal server error' });
    }
  },

  async delete(req, res) {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) return res.status(400).json({ error: "Invalid cell id" });

      const cell = await Cell.findByPk(id);
      if (!cell) return res.status(404).json({ error: "Cell not found" });
      await cell.destroy();
      res.json({ message: "Cell deleted" });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },
};
