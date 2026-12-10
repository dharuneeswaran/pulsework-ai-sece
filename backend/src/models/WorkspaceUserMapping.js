import mongoose from "mongoose";

const workspaceUserMappingSchema = new mongoose.Schema(
{
    
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    workspaceId: {

        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true
    }
    

})

const WorkspaceUserMapping = mongoose.model("WorkspaceUserMapping", workspaceUserMappingSchema, "workspaceUserMappings");



export default WorkspaceUserMapping;