import mongoose from "mongoose";

const workspaceSchema = new mongoose.Schema(
  {
    name: { 
        type: String,
         required: true,
          trim: true 
        },

    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    role:{
        type:String,
        enum:["admin","member"],
        default:"member"
    }
  })

const Workspace = mongoose.model("Workspace", workspaceSchema, "workspaces");
export default Workspace;