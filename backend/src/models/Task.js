import mongoose from "mongoose"

const taskSchema=new mongoose.Schema({
    title:{
        type:String,
        required:true,
        trim:true
    },
    description:{
        type:String,
        required:false,
    },
    owner:{
        type:String,
        required:true,
        trim:true
    },
    status:{
        type:String,
        enum:["todo","in-progress","done"],
        default:"todo"
    },

    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    taskVisibility:{
        type:String,
        enum:["private","public"],
        default:"private"
    },
    workspaceId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Workspace",
        required:false
    },
    attachments: {
        type: [{
            url: { type: String, required: true },
            publicId: { type: String, required: true },
            resourceType: { type: String, required: true },
            format: { type: String },
            originalName: { type: String, required: true },
            bytes: { type: Number },
        }],
        default: [],
    }
});
                           //modelname,schema,collectionname
const Task=mongoose.model("Task",taskSchema,"tasks");
export default Task;