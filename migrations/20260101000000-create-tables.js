'use strict';
/** Esquema inicial reversible y atómico; debe ejecutarse sobre una BD nueva. */
module.exports = {
  async up(q, S) {
    await q.sequelize.transaction(async transaction => {
      const timestamps = () => ({
        createdAt: {type:S.DATE,allowNull:false},
        updatedAt: {type:S.DATE,allowNull:false},
        deletedAt: {type:S.DATE,allowNull:true}
      });
      const id = () => ({type:S.INTEGER,primaryKey:true,autoIncrement:true,allowNull:false});
      await q.createTable('Authors', {
        id:id(), name:{type:S.STRING(120),allowNull:false}, ...timestamps()
      }, {transaction});
      await q.createTable('Posts', {
        id:id(), title:{type:S.STRING(200),allowNull:false}, content:{type:S.TEXT,allowNull:false},
        authorId:{type:S.INTEGER,allowNull:false,references:{model:'Authors',key:'id'},onUpdate:'CASCADE',onDelete:'RESTRICT'},
        ...timestamps()
      }, {transaction});
      await q.addIndex('Posts',['authorId'],{transaction});
      await q.createTable('Users',{
        id:id(),name:{type:S.STRING(120),allowNull:false},email:{type:S.STRING(254),allowNull:false,unique:true},
        password:{type:S.STRING(255),allowNull:false},...timestamps()
      },{transaction});
      // Impide acceso directo desde los roles anon/authenticated de Supabase.
      for (const table of ['Authors','Posts','Users']) {
        await q.sequelize.query('ALTER TABLE "'+table+'" ENABLE ROW LEVEL SECURITY',{transaction});
      }
    });
  },
  async down(q) {
    // Revierte el esquema completo; elimina datos. No ejecutar en producción sin respaldo.
    await q.sequelize.transaction(async transaction => {
      for (const table of ['Posts','Authors','Users']) await q.dropTable(table,{transaction});
    });
  }
};
