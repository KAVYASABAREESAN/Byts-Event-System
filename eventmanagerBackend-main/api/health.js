export default class HealthClass{
    static async getHealth(req,res,next){
        res.json({health:"Ok"})
    }
}