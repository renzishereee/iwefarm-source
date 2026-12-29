import { Op } from 'sequelize';
import { Beds, Product } from '../models/index.js';

const calculateAge = (birthDate) => {
  const birth = new Date(birthDate);
  const now = new Date();
  let totalMonths = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) {
    totalMonths--;
  }
  return Math.max(1, Math.floor(totalMonths / 12) + 1);
};

async function autoIncreaseAge() {
  try {
    console.log('Running cronjob: autoIncreaseAge');
    
    const allBeds = await Beds.findAll({
      where: { birth_date: { [Op.ne]: null } }
    });

    let bedsUpdated = 0;
    for (const bed of allBeds) {
      const newAge = calculateAge(bed.birth_date);
      if (newAge !== bed.age) {
        await bed.update({ age: newAge });
        bedsUpdated++;
      }
    }

    console.log(`Updated ${bedsUpdated} beds with new age`);

    const allProducts = await Product.findAll({
      where: { 
        birth_date: { [Op.ne]: null },
        is_active: true 
      }
    });

    let productsUpdated = 0;
    for (const product of allProducts) {
      const newAge = calculateAge(product.birth_date);
      if (newAge !== product.age) {
        await product.update({ age: newAge });
        productsUpdated++;
      }
    }

    console.log(`Updated ${productsUpdated} products with new age`);
  } catch (error) {
    console.error('Error in autoIncreaseAge cronjob:', error);
  }
}

export default autoIncreaseAge;
