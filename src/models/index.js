'use strict';
const {Sequelize,DataTypes:D} = require('sequelize');
const configs = require('../config/database');

function createModels(env) {
  const {use_env_variable, ...options} = configs[env.mode];
  const sequelize = new Sequelize(env.databaseUrl, options);
  const common = {timestamps:true,paranoid:true};
  const Author = sequelize.define('Author',{name:{type:D.STRING(120),allowNull:false}},common);
  const Post = sequelize.define('Post',{
    title:{type:D.STRING(200),allowNull:false},
    content:{type:D.TEXT,allowNull:false},
    authorId:{type:D.INTEGER,allowNull:false}
  },common);
  const User = sequelize.define('User',{
    name:{type:D.STRING(120),allowNull:false},
    email:{type:D.STRING(254),allowNull:false,unique:true},
    password:{type:D.STRING(255),allowNull:false}
  },{...common,defaultScope:{attributes:{exclude:['password']}},scopes:{withPassword:{attributes:{include:['password']}}}});
  Author.hasMany(Post,{foreignKey:'authorId'});
  Post.belongsTo(Author,{foreignKey:'authorId'});
  return {sequelize,Author,Post,User};
}
module.exports = {createModels};
