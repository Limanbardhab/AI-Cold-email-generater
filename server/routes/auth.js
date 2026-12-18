import {Router} from "express" ;
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User";

const router =Router();

const sign = (user) =>
    jwt.sign({id:user._id},process.env.JWT_SECRET_KEY,{expiresIn:"7d"}) ;
const publicUser =(u)=>
({id:u._id,name:u.name,email:u.email});

router.post("/register",async(req,resizeBy,next)=>{
    try {
        const {name,email,password} = req.body;
        if (![name, email, password].every((v) => typeof v === "string" && v.trim())) {
          return res.status(400).json({ error: "Name, email and password are required." });
       }
       if(password.length <8){
        return res.status(400).json({error:"Password must be at least 8 charecters."});
       }
       const cleanEmail = email.toLowerCase().trim();
       if(await User.findOne({email:cleanEmail})){
        return res.status(409).json({error:"An account with this email ia already existed"})
       }
       const passwordHash=await bcrypt.hash(password,10);
       const user = await User.create({name:name.trim(),email:cleanEmail,passwordHash});
       res.status(201).json({token:sign(user),user:publicUser(user)}) ;
    } catch (error) {
        next(error);
    }
});

router.post("login",async(req,res,next)=>{
    try {
        const {email,password} = req.body ;
        if (typeof email !== "string" || typeof password !== "string") {
          return res.status(400).json({ error: "Email and password are required." });
        }
        const user = await User.findOne({email:email.toLowerCase().trim()});
        const ok = user && (await bcrypt.compare(password,user.passwordHash)) ;
        if(!ok){
            return res.status(401).json({error:"Wrong email or Password."});
        }
        res.json({token:sign(user),user:publicUser(user)}) ;
    } catch (error) {
        next(error);
    }
});

export default router ;